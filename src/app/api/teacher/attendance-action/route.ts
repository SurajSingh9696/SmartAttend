import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import Attendance from '@/models/Attendance';
import Student from '@/models/Student';

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== 'teacher') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await connectDB();
  const { recordId, action } = await req.json();

  if (!recordId || !['approve', 'reject'].includes(action)) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  const existing = await Attendance.findById(recordId);
  if (!existing) {
    return NextResponse.json({ error: 'Record not found' }, { status: 404 });
  }

  const update =
    action === 'approve'
      ? {
          status: 'present',
          riskScore: 0,
          flagReason: undefined,
          reviewedBy: session.user.id,
          reviewedAt: new Date(),
        }
      : {
          status: 'rejected',
          reviewedBy: session.user.id,
          reviewedAt: new Date(),
        };

  const record = await Attendance.findByIdAndUpdate(recordId, update, { new: true });

  if (existing.studentId && existing.status === 'flagged') {
    const stu = await Student.findById(existing.studentId);
    if (stu) {
      const delta = action === 'approve' ? 5 : -10;
      const nextScore = Math.max(0, Math.min(100, (stu.trustScore ?? 100) + delta));
      await Student.findByIdAndUpdate(stu._id, { trustScore: nextScore });
    }
  }

  return NextResponse.json({ success: true, record });
}
