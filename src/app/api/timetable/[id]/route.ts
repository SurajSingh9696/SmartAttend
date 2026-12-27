import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import Timetable from '@/models/Timetable';
import Teacher from '@/models/Teacher';
import { getSystemSettings } from '@/models/SystemSettings';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();
  const { id } = await params;

  const slot = (await Timetable.findById(id)
    .populate('classId', 'name department totalStudents')
    .populate({ path: 'teacherId', populate: { path: 'userId', select: 'name' } })
    .lean()) as {
    _id: { toString(): string };
    subject: string;
    room: string;
    startTime: string;
    endTime: string;
    dayOfWeek: number;
    classId?: { name?: string; totalStudents?: number };
    teacherId?: { userId?: { name?: string } };
    attendanceWindowOpen: boolean;
    attendanceWindowOpenAt?: Date;
    attendanceWindowCloseAt?: Date;
  } | null;

  if (!slot) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  return NextResponse.json({
    slot: {
      id: slot._id.toString(),
      subject: slot.subject,
      room: slot.room,
      startTime: slot.startTime,
      endTime: slot.endTime,
      dayOfWeek: slot.dayOfWeek,
      className: slot.classId?.name || 'Unknown',
      teacherName: slot.teacherId?.userId?.name || 'Instructor',
      totalStudents: slot.classId?.totalStudents ?? 0,
      attendanceWindowOpen: slot.attendanceWindowOpen,
      attendanceWindowOpenAt: slot.attendanceWindowOpenAt,
      attendanceWindowCloseAt: slot.attendanceWindowCloseAt,
    },
  });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || !['admin', 'teacher'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  await connectDB();
  const { id } = await params;
  const body = await req.json();

  const slot = await Timetable.findById(id);
  if (!slot) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  if (typeof body.toggleWindow === 'boolean') {
    const settings = await getSystemSettings();
    const now = new Date();
    if (body.toggleWindow) {
      const durationMinutes = Math.max(5, Number(body.durationMinutes ?? (settings.windowBefore + settings.windowAfter)));
      slot.attendanceWindowOpen = true;
      slot.attendanceWindowOpenAt = now;
      slot.attendanceWindowCloseAt = new Date(now.getTime() + durationMinutes * 60 * 1000);
    } else {
      slot.attendanceWindowOpen = false;
      slot.attendanceWindowCloseAt = now;
    }
  }

  if (session.user.role === 'admin') {
    if (typeof body.subject === 'string' && body.subject.trim()) slot.subject = body.subject.trim();
    if (typeof body.room === 'string' && body.room.trim()) slot.room = body.room.trim();
    if (typeof body.startTime === 'string') slot.startTime = body.startTime;
    if (typeof body.endTime === 'string') slot.endTime = body.endTime;
    if (body.dayOfWeek !== undefined) slot.dayOfWeek = Number(body.dayOfWeek);
    if (body.teacherId) {
      const direct = await Teacher.findById(body.teacherId);
      if (direct) slot.teacherId = direct._id;
    }
  }

  await slot.save();
  return NextResponse.json({ success: true, slot });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  await connectDB();
  const { id } = await params;

  await Timetable.findByIdAndDelete(id);

  return NextResponse.json({ success: true });
}
