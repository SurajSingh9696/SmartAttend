import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import Attendance from '@/models/Attendance';
import Student from '@/models/Student';
import Timetable from '@/models/Timetable';
import Class from '@/models/Class';

export async function GET(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await connectDB();

  const { searchParams } = new URL(req.url);
  const filter = searchParams.get('status') || 'all';

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const query =
    filter === 'flagged'
      ? { status: 'flagged' }
      : filter === 'present'
      ? { status: 'present', reviewedAt: { $exists: true } }
      : filter === 'rejected'
      ? { status: 'rejected' }
      : { $or: [{ status: 'flagged' }, { status: 'rejected' }, { reviewedAt: { $exists: true } }] };

  const [flags, flaggedCount, resolvedCount, totalToday] = await Promise.all([
    Attendance.find(query).sort({ timestamp: -1 }).limit(100).lean(),
    Attendance.countDocuments({ status: 'flagged' }),
    Attendance.countDocuments({ reviewedAt: { $exists: true }, status: { $in: ['present', 'rejected'] } }),
    Attendance.countDocuments({ status: { $in: ['flagged', 'rejected'] }, date: { $gte: todayStart } }),
  ]);

  const studentIds = [...new Set(flags.map(f => f.studentId?.toString()).filter(Boolean))];
  const classIds = [...new Set(flags.map(f => f.classId?.toString()).filter(Boolean))];
  const timetableIds = [...new Set(flags.map(f => f.timetableId?.toString()).filter(Boolean))];

  const [students, classes, timetables] = await Promise.all([
    Student.find({ _id: { $in: studentIds } }).populate('userId', 'name email').lean(),
    Class.find({ _id: { $in: classIds } }).lean(),
    Timetable.find({ _id: { $in: timetableIds } }).lean(),
  ]);

  interface StudentPop { _id: { toString(): string }; rollNo?: string; userId?: { name?: string } }
  interface ClassPop { _id: { toString(): string }; name?: string }
  interface SlotPop { _id: { toString(): string }; subject?: string }
  interface FlagDoc {
    _id: { toString(): string };
    studentId?: { toString(): string };
    classId?: { toString(): string };
    timetableId?: { toString(): string };
    date?: Date;
    timestamp?: Date;
    flagReason?: string;
    status: string;
    riskScore?: number;
    deviceId?: string;
    ipAddress?: string;
    reviewedAt?: Date;
  }

  const studentMap: Record<string, StudentPop> = {};
  (students as unknown as StudentPop[]).forEach((s) => { studentMap[s._id.toString()] = s; });
  const classMap: Record<string, ClassPop> = {};
  (classes as unknown as ClassPop[]).forEach((c) => { classMap[c._id.toString()] = c; });
  const timetableMap: Record<string, SlotPop> = {};
  (timetables as unknown as SlotPop[]).forEach((t) => { timetableMap[t._id.toString()] = t; });

  const enriched = (flags as unknown as FlagDoc[]).map((f) => {
    const stu = f.studentId ? studentMap[f.studentId.toString()] : undefined;
    const cls = f.classId ? classMap[f.classId.toString()] : undefined;
    const slot = f.timetableId ? timetableMap[f.timetableId.toString()] : undefined;
    return {
      id: f._id.toString(),
      student: stu?.userId?.name || 'Unknown',
      rollNo: stu?.rollNo || '—',
      class: cls ? `${slot?.subject || 'Class'} · ${cls.name}` : slot?.subject || 'Unknown',
      date: f.date ? new Date(f.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—',
      time: f.timestamp ? new Date(f.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—',
      reason: f.flagReason || (f.status === 'rejected' ? 'Rejected due to policy/verification failure' : 'Suspicious activity'),
      risk: f.riskScore ?? 0,
      deviceId: f.deviceId || '—',
      ipAddress: f.ipAddress || '—',
      status: f.status,
      reviewedAt: f.reviewedAt || null,
    };
  });

  const avgRisk = enriched.length > 0
    ? Math.round(enriched.reduce((acc, item) => acc + item.risk, 0) / enriched.length)
    : 0;

  return NextResponse.json({
    flags: enriched,
    stats: {
      totalToday,
      pending: flaggedCount,
      resolved: resolvedCount,
      avgRisk,
    },
  });
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id, action } = await req.json();
  if (!id || !['approve', 'reject'].includes(action)) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  await connectDB();

  const existing = await Attendance.findById(id);
  if (!existing) {
    return NextResponse.json({ error: 'Record not found' }, { status: 404 });
  }

  const newStatus = action === 'approve' ? 'present' : 'rejected';
  await Attendance.findByIdAndUpdate(id, {
    status: newStatus,
    reviewedBy: session.user.id,
    reviewedAt: new Date(),
  });

  // Restore slight trust if approved from flagged; penalize if explicitly rejected
  if (existing.studentId) {
    const stu = await Student.findById(existing.studentId);
    if (stu) {
      const delta = action === 'approve' ? 5 : -10;
      const nextScore = Math.max(0, Math.min(100, (stu.trustScore ?? 100) + delta));
      await Student.findByIdAndUpdate(stu._id, { trustScore: nextScore });
    }
  }

  return NextResponse.json({ success: true, newStatus });
}
