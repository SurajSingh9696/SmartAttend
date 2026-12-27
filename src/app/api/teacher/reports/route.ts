import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import Teacher from '@/models/Teacher';
import Timetable from '@/models/Timetable';
import Attendance from '@/models/Attendance';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface PopulatedSlot {
  _id: { toString(): string };
  subject: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room: string;
  classId?: { name?: string; department?: string; totalStudents?: number };
}

export async function GET() {
  const session = await auth();
  if (!session || session.user.role !== 'teacher') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await connectDB();

  const teacher = (await Teacher.findOne({ userId: session.user.id }).lean()) as { _id: unknown } | null;
  if (!teacher) {
    return NextResponse.json({ reports: [], summary: { totalSlots: 0, totalPresent: 0, totalFlagged: 0, avgRate: 0 } });
  }

  const slots = (await Timetable.find({ teacherId: teacher._id, isActive: true })
    .populate('classId', 'name department totalStudents')
    .sort({ dayOfWeek: 1, startTime: 1 })
    .lean()) as unknown as PopulatedSlot[];

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const reports = await Promise.all(
    slots.map(async (slot) => {
      const [todayPresent, todayFlagged, totalRecords, totalPresent, totalFlagged, totalRejected] = await Promise.all([
        Attendance.countDocuments({ timetableId: slot._id, date: { $gte: todayStart }, status: 'present' }),
        Attendance.countDocuments({ timetableId: slot._id, date: { $gte: todayStart }, status: 'flagged' }),
        Attendance.countDocuments({ timetableId: slot._id }),
        Attendance.countDocuments({ timetableId: slot._id, status: 'present' }),
        Attendance.countDocuments({ timetableId: slot._id, status: 'flagged' }),
        Attendance.countDocuments({ timetableId: slot._id, status: 'rejected' }),
      ]);

      const enrolled = slot.classId?.totalStudents ?? 0;
      const todayPct = enrolled > 0 ? Math.round((todayPresent / enrolled) * 100) : 0;
      const overallPct = totalRecords > 0 ? Math.round((totalPresent / totalRecords) * 100) : 0;

      return {
        id: slot._id.toString(),
        subject: slot.subject,
        className: slot.classId?.name || 'Unknown',
        department: slot.classId?.department || '',
        day: DAYS[slot.dayOfWeek] || '—',
        dayOfWeek: slot.dayOfWeek,
        time: `${slot.startTime}–${slot.endTime}`,
        room: slot.room,
        enrolled,
        today: {
          present: todayPresent,
          flagged: todayFlagged,
          absent: Math.max(0, enrolled - todayPresent - todayFlagged),
          pct: todayPct,
        },
        overall: {
          totalRecords,
          present: totalPresent,
          flagged: totalFlagged,
          rejected: totalRejected,
          pct: overallPct,
        },
      };
    })
  );

  const totalPresent = reports.reduce((acc, r) => acc + r.overall.present, 0);
  const totalRecords = reports.reduce((acc, r) => acc + r.overall.totalRecords, 0);
  const totalFlagged = reports.reduce((acc, r) => acc + r.overall.flagged, 0);
  const avgRate = totalRecords > 0 ? Math.round((totalPresent / totalRecords) * 100) : 0;

  return NextResponse.json({
    reports,
    summary: {
      totalSlots: reports.length,
      totalPresent,
      totalFlagged,
      avgRate,
    },
  });
}
