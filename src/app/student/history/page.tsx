import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Sidebar from '@/components/shared/Sidebar';
import StudentHistoryView from '@/components/student/StudentHistoryView';
import { connectDB } from '@/lib/db';
import Student from '@/models/Student';
import Attendance from '@/models/Attendance';
import Timetable from '@/models/Timetable';

export default async function HistoryPage() {
  const session = await auth();
  if (!session) redirect('/login');
  if (session.user.role !== 'student') redirect('/');

  await connectDB();

  interface StuDoc { _id: unknown }
  interface AttDoc {
    timetableId?: { toString(): string };
    date: Date;
    timestamp?: Date;
    status: string;
    riskScore?: number;
    flagReason?: string;
  }
  interface SlotTitle { _id: { toString(): string }; subject: string }

  const student = (await Student.findOne({ userId: session.user.id }).lean()) as unknown as StuDoc | null;
  if (!student) {
    return (
      <div className="layout-with-sidebar">
        <Sidebar role="student" userName={session.user.name || 'Student'} />
        <div className="main-content animate-fade-in">
          <div className="page-header"><h1>My Attendance</h1></div>
          <div className="alert alert-warning">Student profile not found. Please contact your administrator.</div>
        </div>
      </div>
    );
  }

  const records = (await Attendance.find({ studentId: student._id })
    .sort({ date: -1, timestamp: -1 })
    .lean()) as unknown as AttDoc[];

  const timetableIds = [...new Set(records.map((r) => r.timetableId?.toString()))].filter(Boolean);
  const slots = (await Timetable.find({ _id: { $in: timetableIds } }).select('subject').lean()) as unknown as SlotTitle[];
  const slotMap: Record<string, string> = {};
  slots.forEach((s) => { slotMap[s._id.toString()] = s.subject; });

  const history = records.map((r) => ({
    date: new Date(r.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
    subject: (r.timetableId && slotMap[r.timetableId.toString()]) || 'Unknown Subject',
    time: r.timestamp ? new Date(r.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—',
    status: r.status,
    riskScore: r.riskScore ?? 0,
    flagReason: r.flagReason || null,
  }));

  const total = history.length;
  const present = history.filter((h) => h.status === 'present').length;
  const absent = history.filter((h) => h.status === 'absent').length;
  const flagged = history.filter((h) => h.status === 'flagged').length;
  const pct = total > 0 ? Math.round((present / total) * 100) : 0;

  return (
    <div className="layout-with-sidebar">
      <Sidebar role="student" userName={session.user.name || 'Student'} />
      <StudentHistoryView
        history={history}
        stats={{ total, present, absent, flagged, pct }}
      />
    </div>
  );
}
