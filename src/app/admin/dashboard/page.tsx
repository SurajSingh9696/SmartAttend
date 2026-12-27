import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Sidebar from '@/components/shared/Sidebar';
import Link from 'next/link';
import { connectDB } from '@/lib/db';
import User from '@/models/User';
import Class from '@/models/Class';
import Attendance from '@/models/Attendance';
import Student from '@/models/Student';
import { getSystemSettings } from '@/models/SystemSettings';
import {
  Users,
  Presentation,
  School,
  ShieldAlert,
  ChevronRight,
  Upload,
  CalendarClock,
  Settings,
  CheckCircle2,
  Activity,
} from 'lucide-react';

export default async function AdminDashboard() {
  const session = await auth();
  if (!session) redirect('/login');
  if (session.user.role !== 'admin') redirect('/');

  await connectDB();

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [totalStudents, totalTeachers, totalClasses, fraudToday, settings] = await Promise.all([
    User.countDocuments({ role: 'student', isActive: true }),
    User.countDocuments({ role: 'teacher', isActive: true }),
    Class.countDocuments({}),
    Attendance.countDocuments({ status: 'flagged', date: { $gte: todayStart } }),
    getSystemSettings(),
  ]);

  interface FlagDocLean {
    studentId?: { toString(): string };
    classId?: { toString(): string };
    flagReason?: string;
    riskScore?: number;
    timestamp?: Date;
  }
  interface StuPopLean { _id: { toString(): string }; userId?: { name?: string } }
  interface ClsLean { _id: { toString(): string }; name?: string }

  const recentFlagDocs = (await Attendance.find({ status: 'flagged', date: { $gte: todayStart } })
    .sort({ timestamp: -1 })
    .limit(5)
    .lean()) as unknown as FlagDocLean[];

  const stuIds = recentFlagDocs.map((f) => f.studentId).filter(Boolean);
  const students = (await Student.find({ _id: { $in: stuIds } }).populate('userId', 'name').lean()) as unknown as StuPopLean[];
  const stuMap: Record<string, string> = {};
  students.forEach((s) => { stuMap[s._id.toString()] = s.userId?.name || 'Unknown'; });

  const classIds = recentFlagDocs.map((f) => f.classId).filter(Boolean);
  const classes = (await Class.find({ _id: { $in: classIds } }).lean()) as unknown as ClsLean[];
  const clsMap: Record<string, string> = {};
  classes.forEach((c) => { clsMap[c._id.toString()] = c.name || 'Unknown'; });

  const recentFraud = recentFlagDocs.map((f) => ({
    student: (f.studentId && stuMap[f.studentId.toString()]) || 'Unknown',
    class: (f.classId && clsMap[f.classId.toString()]) || 'Unknown',
    reason: f.flagReason || 'Suspicious activity',
    risk: f.riskScore ?? 0,
    time: f.timestamp ? new Date(f.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—',
  }));

  const stats = [
    { label: 'Total Students', value: totalStudents.toLocaleString(), color: 'var(--accent-light)', Icon: Users },
    { label: 'Total Faculty', value: totalTeachers.toLocaleString(), color: 'var(--cyan)', Icon: Presentation },
    { label: 'Active Classes', value: totalClasses.toLocaleString(), color: 'var(--emerald)', Icon: School },
    { label: 'Fraud Flags Today', value: fraudToday.toLocaleString(), color: 'var(--rose)', Icon: ShieldAlert },
  ];

  const QUICK_ACTIONS = [
    { href: '/admin/users', label: 'Manage & Import Users', desc: 'Add accounts or bulk import CSV rosters', Icon: Upload },
    { href: '/admin/timetable', label: 'Timetable Scheduler', desc: 'Configure slots and automated windows', Icon: CalendarClock },
    { href: '/admin/fraud', label: 'Review Fraud Queue', desc: `${fraudToday} flagged record${fraudToday === 1 ? '' : 's'} today`, Icon: ShieldAlert },
    { href: '/admin/settings', label: 'System Policy', desc: `QR ${settings.qrInterval}s · Geo ${settings.geoRadius}m`, Icon: Settings },
  ];

  return (
    <div className="layout-with-sidebar">
      <Sidebar role="admin" userName={session.user.name || 'Admin'} />
      <div className="main-content animate-fade-in">
        <div className="page-header">
          <h1>
            Institution <span className="serif-accent">Control Center</span>
          </h1>
          <p>Live operational overview across rosters, classes, and verification policies</p>
        </div>

        <div className="grid-4" style={{ marginBottom: '1.75rem' }}>
          {stats.map((s) => (
            <div key={s.label} className="stat-card">
              <div className="stat-card-top">
                <div className="stat-icon-box"><s.Icon size={17} style={{ color: s.color }} /></div>
              </div>
              <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="grid-2" style={{ marginBottom: '1.5rem' }}>
          <div className="card">
            <h3 style={{ marginBottom: '1.15rem' }}>Quick Actions</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              {QUICK_ACTIONS.map((a) => (
                <Link
                  key={a.href}
                  href={a.href}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.9rem',
                    padding: '0.85rem 1rem',
                    background: 'var(--glass)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--glass-border)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <div className="stat-icon-box" style={{ width: 34, height: 34 }}>
                    <a.Icon size={16} style={{ color: 'var(--accent-light)' }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{a.label}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{a.desc}</div>
                  </div>
                  <ChevronRight size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                </Link>
              ))}
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem' }}>
              <h3>Recent Fraud Flags</h3>
              <Link href="/admin/fraud" className="btn btn-secondary btn-sm">Review Queue</Link>
            </div>
            {recentFraud.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)' }}>
                <CheckCircle2 size={28} style={{ color: 'var(--emerald)', margin: '0 auto 0.5rem' }} />
                <p style={{ margin: 0, fontSize: '0.86rem' }}>No flagged attempts recorded today.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {recentFraud.map((f, i) => (
                  <div
                    key={i}
                    style={{
                      padding: '0.85rem',
                      background: 'var(--rose-glow)',
                      border: '1px solid rgba(244, 63, 94, 0.22)',
                      borderRadius: 'var(--radius-md)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem', gap: '0.5rem' }}>
                      <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{f.student}</span>
                      <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{f.time}</span>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>{f.class}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.76rem', color: 'var(--rose)' }}>{f.reason}</span>
                      <span className="badge badge-danger">Risk: {f.risk}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Activity size={17} style={{ color: 'var(--emerald)' }} /> Engine Status
          </h3>
          <div className="grid-3">
            {[
              { label: 'Attendance Engine', status: 'Online' },
              { label: 'QR Rotation', status: `Active (${settings.qrInterval}s)` },
              { label: 'Fraud Detector', status: `Threshold ${settings.riskThreshold}/${settings.fraudThreshold}` },
              { label: 'Cron Scheduler', status: 'Running' },
              { label: 'Database', status: 'Connected' },
              { label: 'HMAC Signing', status: 'SHA-256 Active' },
            ].map((s) => (
              <div
                key={s.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.85rem',
                  background: 'var(--glass)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--glass-border)',
                }}
              >
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--emerald)', flexShrink: 0 }} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.82rem' }}>{s.label}</div>
                  <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--emerald)' }}>{s.status}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
