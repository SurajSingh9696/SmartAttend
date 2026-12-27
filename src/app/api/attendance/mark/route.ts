import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import Attendance, { IVerificationStep } from '@/models/Attendance';
import Student from '@/models/Student';
import Timetable from '@/models/Timetable';
import { decodeAndValidateQR } from '@/lib/qr';
import { isCampusIP, isWithinCampus, runFraudCheck } from '@/lib/fraud';
import { getSystemSettings } from '@/models/SystemSettings';

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== 'student') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { timetableId, qrEncoded, deviceId, fingerprint, gpsLat, gpsLng, faceVerified, livenessVerified } = body;

  await connectDB();

  const [student, slot, settings] = await Promise.all([
    Student.findOne({ userId: session.user.id }),
    Timetable.findById(timetableId),
    getSystemSettings(),
  ]);

  if (!student) return NextResponse.json({ error: 'Student not found' }, { status: 404 });
  if (!slot) return NextResponse.json({ error: 'Timetable not found' }, { status: 404 });

  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);

  // Prevent duplicate submission for the same slot today
  const existingToday = await Attendance.findOne({
    studentId: student._id,
    timetableId,
    date: { $gte: todayStart },
    status: { $in: ['present', 'flagged'] },
  });
  if (existingToday) {
    return NextResponse.json({
      error: 'Attendance already recorded for this session today',
      status: existingToday.status,
      attendanceId: existingToday._id,
    }, { status: 409 });
  }

  const steps: IVerificationStep[] = [];
  let rejected = false;
  let riskScore = 0;

  // ── 1. Device Check ──────────────────────
  const deviceMatch = !student.deviceId || student.deviceId === deviceId;
  steps.push({
    step: 'Device Check',
    status: deviceMatch ? 'pass' : 'fail',
    detail: deviceMatch ? 'Device matches registered device' : 'Unknown device detected',
  });
  if (!deviceMatch) { rejected = true; riskScore += 40; }

  // ── 2. Time Check ────────────────────────
  const windowOpen = Boolean(
    slot.attendanceWindowOpen &&
    slot.attendanceWindowOpenAt &&
    slot.attendanceWindowCloseAt &&
    now >= new Date(slot.attendanceWindowOpenAt) &&
    now <= new Date(slot.attendanceWindowCloseAt)
  );
  steps.push({
    step: 'Time Check',
    status: windowOpen ? 'pass' : 'fail',
    detail: windowOpen ? 'Within attendance window' : 'Outside attendance window',
  });
  if (!windowOpen) { rejected = true; }

  // ── 3. Location Check ────────────────────
  const hasLocation = gpsLat !== undefined && gpsLng !== undefined;
  const withinGeo = hasLocation
    ? isWithinCampus(Number(gpsLat), Number(gpsLng), settings.campusLat, settings.campusLng, settings.geoRadius)
    : false;
  steps.push({
    step: 'Location Check',
    status: hasLocation && withinGeo ? 'pass' : 'fail',
    detail: hasLocation
      ? withinGeo
        ? `GPS: ${Number(gpsLat).toFixed(4)}, ${Number(gpsLng).toFixed(4)} (within ${settings.geoRadius}m)`
        : `GPS outside ${settings.geoRadius}m radius`
      : 'Location unavailable',
  });

  // ── 4. Network Check ─────────────────────
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const isKnownIP = !settings.vpnBlocking || isCampusIP(ip, settings.campusIpRanges);
  steps.push({
    step: 'Network Check',
    status: isKnownIP ? 'pass' : 'fail',
    detail: isKnownIP ? 'Campus network verified' : `Non-campus IP: ${ip}`,
  });
  if (!isKnownIP) riskScore += 10;

  // ── 5. QR Validation ─────────────────────
  const qrResult = decodeAndValidateQR(qrEncoded, slot.classId.toString(), timetableId);
  steps.push({
    step: 'QR Validation',
    status: qrResult.valid ? 'pass' : 'fail',
    detail: qrResult.valid ? 'QR token valid' : qrResult.reason,
  });
  if (!qrResult.valid) { rejected = true; riskScore += 30; }

  // ── 6. Face + Liveness ───────────────────
  const faceOk = !settings.faceRequired || Boolean(faceVerified && livenessVerified);
  steps.push({
    step: 'Face + Liveness',
    status: !settings.faceRequired ? 'skip' : faceOk ? 'pass' : 'fail',
    detail: !settings.faceRequired
      ? 'Disabled by administrator policy'
      : faceOk
      ? 'Face match and liveness confirmed'
      : 'Face/liveness check failed',
  });
  if (!faceOk) { rejected = true; riskScore += 20; }

  // ── 7. Fraud Check ───────────────────────
  const now10MinAgo = new Date(Date.now() - 10 * 60 * 1000);
  const recentByDevice = deviceId
    ? await Attendance.countDocuments({
        deviceId,
        studentId: { $ne: student._id },
        timestamp: { $gte: now10MinAgo },
      })
    : 0;

  const fraudResult = runFraudCheck({
    studentId: student._id.toString(),
    deviceId,
    browserFingerprint: fingerprint,
    ipAddress: ip,
    gpsLat,
    gpsLng,
    submittedAt: now,
    recentAttendanceByDevice: recentByDevice,
    timeSinceWindowOpen: slot.attendanceWindowOpenAt
      ? Math.floor((now.getTime() - new Date(slot.attendanceWindowOpenAt).getTime()) / 1000)
      : 999,
    settings,
  });
  steps.push(fraudResult.verificationStep);
  riskScore = Math.min(100, riskScore + fraudResult.riskScore);

  let finalStatus: 'present' | 'flagged' | 'rejected' = 'present';
  if (rejected || riskScore >= settings.fraudThreshold) finalStatus = 'rejected';
  else if (fraudResult.status === 'fraud' || fraudResult.status === 'suspicious') finalStatus = 'flagged';

  // Save device binding if first time
  if (!student.deviceId && deviceId) {
    await Student.findByIdAndUpdate(student._id, { deviceId, browserFingerprint: fingerprint });
  }

  // Clamp trust score cleanly within [0, 100]
  if (fraudResult.trustScoreDeduction > 0) {
    const nextTrust = Math.max(0, Math.min(100, (student.trustScore ?? 100) - fraudResult.trustScoreDeduction));
    await Student.findByIdAndUpdate(student._id, {
      trustScore: nextTrust,
      $inc: { flaggedCount: finalStatus === 'flagged' ? 1 : 0 },
    });
  }

  const attendance = await Attendance.create({
    studentId: student._id,
    classId: slot.classId,
    timetableId,
    date: todayStart,
    timestamp: now,
    status: finalStatus,
    riskScore,
    trustScoreAtTime: student.trustScore,
    verificationSteps: steps,
    deviceId,
    browserFingerprint: fingerprint,
    ipAddress: ip,
    gpsLat,
    gpsLng,
    flagReason: fraudResult.flags.join('; ') || undefined,
  });

  return NextResponse.json({
    success: true,
    status: finalStatus,
    riskScore,
    steps,
    attendanceId: attendance._id,
    flags: fraudResult.flags,
  });
}
