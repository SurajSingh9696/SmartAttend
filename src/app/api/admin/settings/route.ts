import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import SystemSettings, { getSystemSettings } from '@/models/SystemSettings';
import { syncAttendanceWindows } from '@/lib/attendance-sync';

export async function GET() {
  const session = await auth();
  if (!session || !['admin', 'superadmin'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await connectDB();
  const settings = await getSystemSettings();
  return NextResponse.json({ settings });
}

export async function PUT(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  await connectDB();
  const body = await req.json();

  const windowBefore = Math.max(0, Math.min(60, Number(body.windowBefore ?? 10)));
  const windowAfter = Math.max(1, Math.min(60, Number(body.windowAfter ?? 5)));
  const geoRadius = Math.max(20, Math.min(2000, Number(body.geoRadius ?? 100)));
  const qrInterval = Math.max(5, Math.min(120, Number(body.qrInterval ?? 15)));
  const riskThreshold = Math.max(10, Math.min(90, Number(body.riskThreshold ?? 30)));
  const fraudThreshold = Math.max(riskThreshold + 5, Math.min(100, Number(body.fraudThreshold ?? 70)));
  const vpnBlocking = Boolean(body.vpnBlocking ?? true);
  const faceRequired = Boolean(body.faceRequired ?? true);
  const campusLat = Number.isFinite(Number(body.campusLat)) ? Number(body.campusLat) : 28.7041;
  const campusLng = Number.isFinite(Number(body.campusLng)) ? Number(body.campusLng) : 77.1025;

  const updated = await SystemSettings.findOneAndUpdate(
    { key: 'global' },
    {
      $set: {
        windowBefore,
        windowAfter,
        geoRadius,
        qrInterval,
        riskThreshold,
        fraudThreshold,
        vpnBlocking,
        faceRequired,
        campusLat,
        campusLng,
      },
    },
    { upsert: true, new: true, lean: true }
  );

  // Immediately re-evaluate open/close windows using updated thresholds
  void syncAttendanceWindows();

  return NextResponse.json({ success: true, settings: updated });
}
