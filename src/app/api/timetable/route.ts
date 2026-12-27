import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import Timetable from '@/models/Timetable';
import Teacher from '@/models/Teacher';
import { syncAttendanceWindows } from '@/lib/attendance-sync';

export async function GET(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  await connectDB();
  await syncAttendanceWindows();

  const { searchParams } = new URL(req.url);
  const classId = searchParams.get('classId');
  const query = classId ? { classId } : {};
  const slots = await Timetable.find(query)
    .populate('classId', 'name department')
    .populate({ path: 'teacherId', populate: { path: 'userId', select: 'name email' } })
    .lean();

  interface SlotDoc {
    _id: { toString(): string };
    teacherId?: { _id?: { toString(): string }; userId?: { name?: string }; toString(): string } | string;
    [key: string]: unknown;
  }

  const formatted = (slots as unknown as SlotDoc[]).map((s) => {
    const tObj = typeof s.teacherId === 'object' && s.teacherId !== null ? s.teacherId : null;
    return {
      ...s,
      _id: s._id.toString(),
      teacherId: tObj?._id?.toString() || (typeof s.teacherId === 'string' ? s.teacherId : s.teacherId?.toString()) || '',
      teacherName: tObj?.userId?.name || 'Unassigned',
    };
  });

  return NextResponse.json({ slots: formatted });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  await connectDB();
  const body = await req.json();

  // If caller passed a User._id instead of Teacher._id, resolve it cleanly
  let resolvedTeacherId = body.teacherId;
  const directTeacher = await Teacher.findById(resolvedTeacherId);
  if (!directTeacher) {
    const byUser = await Teacher.findOne({ userId: resolvedTeacherId });
    if (byUser) resolvedTeacherId = byUser._id;
  }

  const slot = await Timetable.create({ ...body, teacherId: resolvedTeacherId });
  await syncAttendanceWindows();
  return NextResponse.json({ slot }, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  await connectDB();
  const body = await req.json();
  const { id, ...update } = body;
  const slot = await Timetable.findByIdAndUpdate(id, update, { new: true });
  return NextResponse.json({ slot });
}
