import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Sidebar from '@/components/shared/Sidebar';
import Link from 'next/link';
import { connectDB } from '@/lib/db';
import Teacher from '@/models/Teacher';
import Timetable from '@/models/Timetable';
import Attendance from '@/models/Attendance';
import Class from '@/models/Class';
import { syncAttendanceWindows } from '@/lib/attendance-sync';
import {
  Info,
  BookOpen,
  Users,
  AlertTriangle,
  TrendingUp,
  ArrowRight,
  Calendar,
} from 'lucide-react';

export default async function TeacherDashboard() {
  const session = await auth();
  if (!session) redirect('/login');
  if (session.user.role !== 'teacher') redirect('/');

  await connectDB();
  await syncAttendanceWindows();

  interface TeacherClassItem {
    id: string;
    subject: string;
    class: string;
    room: string;
    startTime: string;
    endTime: string;
    present: number;
    flagged: number;
    total: number;
    status: 'active' | 'upcoming';
  }
  interface SlotLean {
    _id: { toString(): string };
    classId: unknown;
    subject: string;
    room: string;
    startTime: string;
    endTime: string;
    attendanceWindowOpen?: boolean;
    attendanceWindowOpenAt?: Date;
    attendanceWindowCloseAt?: Date;
  }

  const teacher = (await Teacher.findOne({ userId: session.user.id }).lean()) as { _id: unknown } | null;

  let classes: TeacherClassItem[] = [];
  let stats = { assignedClasses: 0, studentsToday: 0, flaggedAttempts: 0, avgAttendance: '0%' };

  if (teacher) {
    const today = new Date().getDay();
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todaySlots = (await Timetable.find({
      teacherId: teacher._id,
      dayOfWeek: today,
      isActive: true,
    }).lean()) as unknown as SlotLean[];

    classes = await Promise.all(
      todaySlots.map(async (slot) => {
        const [presentCount, flaggedCount, cls] = await Promise.all([
          Attendance.countDocuments({ timetableId: slot._id, date: { $gte: todayStart }, status: 'present' }),
          Attendance.countDocuments({ timetableId: slot._id, date: { $gte: todayStart }, status: 'flagged' }),
          Class.findById(slot.classId).lean() as Promise<{ name?: string; totalStudents?: number } | null>,
        ]);
        const total = cls?.totalStudents ?? 0;
        const now = new Date();
        const isOpen = !!(
          slot.attendanceWindowOpen &&
          slot.attendanceWindowOpenAt &&
          slot.attendanceWindowCloseAt &&
          now >= new Date(slot.attendanceWindowOpenAt) &&
          now <= new Date(slot.attendanceWindowCloseAt)
        );
        return {
          id: slot._id.toString(),
          subject: slot.subject,
          class: cls?.name || 'Unknown',
          room: slot.room,
          startTime: slot.startTime,
          endTime: slot.endTime,
          present: presentCount,
          flagged: flaggedCount,
          total,
          status: isOpen ? 'active' : 'upcoming',
        };
      })
    );

    const totalStudents = classes.reduce((a, c) => a + c.present, 0);
    const totalFlagged = classes.reduce((a, c) => a + c.flagged, 0);
    const totalPossible = classes.reduce((a, c) => a + c.total, 0);
    stats = {
      assignedClasses: classes.length,
      studentsToday: totalStudents,
      flaggedAttempts: totalFlagged,
      avgAttendance: (totalPossible > 0 ? Math.round((totalStudents / totalPossible) * 100) : 0) + '%',
    };
  }

  const activeClass = classes.find((c) => c.status === 'active');

  return (
    <div className="layout-with-sidebar">
      <Sidebar role="teacher" userName={session.user.name || 'Teacher'} />
      <div className="main-content animate-fade-in">
        <div className="page-header">
          <h1>
            Faculty <span className="serif-accent">Workspace</span>
          </h1>
          <p>Live classroom oversight — windows open automatically based on the schedule</p>
        </div>

        <div className="alert alert-info" style={{ marginBottom: '1.75rem' }}>
          <Info size={17} style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent-light)' }} />
          <div style={{ fontSize: '0.84rem' }}>
            <strong>Automated Attendance:</strong> Windows open and close automatically. Use Live View to project the rotating QR code or review flagged entries.
          </div>
        </div>

        {!teacher && (
          <div className="alert alert-warning" style={{ marginBottom: '1.75rem' }}>
            <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2, color: 'var(--amber)' }} />
            <div>Teacher profile not found. Please contact your institution administrator.</div>
          </div>
        )}

        <div className="grid-4" style={{ marginBottom: '1.75rem' }}>
          {[
            { label: 'Today Classes', value: stats.assignedClasses, color: 'var(--accent-light)', Icon: BookOpen },
            { label: 'Present Today', value: stats.studentsToday, color: 'var(--emerald)', Icon: Users },
            { label: 'Flagged Attempts', value: stats.flaggedAttempts, color: 'var(--rose)', Icon: AlertTriangle },
            { label: 'Avg Attendance', value: stats.avgAttendance, color: 'var(--cyan)', Icon: TrendingUp },
          ].map((s) => (
            <div key={s.label} className="stat-card">
              <div className="stat-card-top">
                <div className="stat-icon-box"><s.Icon size={17} style={{ color: s.color }} /></div>
              </div>
              <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {activeClass && (
          <div className="card" style={{ marginBottom: '1.75rem', borderColor: 'rgba(16, 185, 129, 0.35)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                  <div className="live-dot" />
                  <span className="badge badge-success">LIVE SESSION</span>
                </div>
                <h2 style={{ fontSize: '1.25rem' }}>{activeClass.subject} &middot; {activeClass.class}</h2>
                <p className="mono" style={{ margin: '0.15rem 0 0', fontSize: '0.82rem' }}>
                  Room {activeClass.room} &middot; {activeClass.startTime}–{activeClass.endTime}
                </p>
              </div>
              <Link href={`/teacher/class/${activeClass.id}`} className="btn btn-primary">
                Open Live View <ArrowRight size={15} />
              </Link>
            </div>

            <div className="grid-3">
              <div style={{ textAlign: 'center', padding: '0.9rem', background: 'var(--emerald-glow)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                <div className="font-display" style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--emerald)' }}>{activeClass.present}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Present</div>
              </div>
              <div style={{ textAlign: 'center', padding: '0.9rem', background: 'var(--rose-glow)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(244, 63, 94, 0.2)' }}>
                <div className="font-display" style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--rose)' }}>{Math.max(0, activeClass.total - activeClass.present)}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Pending / Absent</div>
              </div>
              <div style={{ textAlign: 'center', padding: '0.9rem', background: 'var(--amber-glow)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
                <div className="font-display" style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--amber)' }}>{activeClass.flagged}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Flagged</div>
              </div>
            </div>

            {activeClass.total > 0 && (
              <>
                <div className="progress-bar" style={{ marginTop: '1rem' }}>
                  <div className="progress-fill" style={{ width: `${(activeClass.present / activeClass.total) * 100}%`, background: 'var(--emerald)' }} />
                </div>
                <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.4rem', textAlign: 'right' }}>
                  {Math.round((activeClass.present / activeClass.total) * 100)}% attendance
                </div>
              </>
            )}
          </div>
        )}

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Calendar size={17} style={{ color: 'var(--accent-light)' }} /> Today&apos;s Schedule
            </h3>
            <Link href="/teacher/reports" className="btn btn-secondary btn-sm">View Reports</Link>
          </div>
          {classes.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>
              No classes scheduled for today.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {classes.map((cls) => (
                <div
                  key={cls.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.9rem',
                    padding: '1rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--glass)',
                    border: '1px solid var(--glass-border)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flex: '1 1 220px', minWidth: 0 }}>
                    <div style={{ width: 4, height: 42, borderRadius: 2, background: cls.status === 'active' ? 'var(--emerald)' : 'var(--border-strong)', flexShrink: 0 }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                        {cls.subject} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>&middot; {cls.class}</span>
                      </div>
                      <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        Room {cls.room} &middot; {cls.startTime}–{cls.endTime}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                    <span className="mono" style={{ fontWeight: 700, fontSize: '0.88rem' }}>{cls.present}/{cls.total}</span>
                    {cls.flagged > 0 && <span className="badge badge-warning">{cls.flagged} flagged</span>}
                    <span className={`badge ${cls.status === 'active' ? 'badge-success' : 'badge-info'}`}>
                      {cls.status === 'active' ? 'Live' : 'Scheduled'}
                    </span>
                    <Link href={`/teacher/class/${cls.id}`} className="btn btn-secondary btn-sm">
                      Live View <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
