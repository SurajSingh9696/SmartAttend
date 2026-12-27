import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Sidebar from '@/components/shared/Sidebar';
import AnalyticsCharts from '@/components/admin/AnalyticsCharts';
import { connectDB } from '@/lib/db';
import Attendance from '@/models/Attendance';
import Student from '@/models/Student';
import Timetable from '@/models/Timetable';
import Class from '@/models/Class';
import { BarChart3, Users, ShieldAlert, CalendarCheck, TrendingUp } from 'lucide-react';

export default async function AnalyticsPage() {
  const session = await auth();
  if (!session) redirect('/login');
  if (session.user.role !== 'admin') redirect('/');

  await connectDB();

  const [totalRecords, presentRecords, flaggedRecords] = await Promise.all([
    Attendance.countDocuments({}),
    Attendance.countDocuments({ status: 'present' }),
    Attendance.countDocuments({ status: 'flagged' }),
  ]);
  const overallPct = totalRecords > 0 ? Math.round((presentRecords / totalRecords) * 100) : 0;

  const allStudents = (await Student.find({}).lean()) as Array<{ _id: unknown }>;
  let belowThreshold = 0;
  for (const student of allStudents) {
    const stuTotal = await Attendance.countDocuments({ studentId: student._id });
    const stuPresent = await Attendance.countDocuments({ studentId: student._id, status: 'present' });
    const pct = stuTotal > 0 ? (stuPresent / stuTotal) * 100 : 100;
    if (stuTotal > 0 && pct < 75) belowThreshold++;
  }

  const fraudRate = totalRecords > 0 ? ((flaggedRecords / totalRecords) * 100).toFixed(1) : '0.0';

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const classesToday = await Attendance.distinct('timetableId', { date: { $gte: todayStart } });

  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dailyData: { day: string; pct: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const dayStart = new Date();
    dayStart.setDate(dayStart.getDate() - i);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setHours(23, 59, 59, 999);
    const [dTotal, dPresent] = await Promise.all([
      Attendance.countDocuments({ date: { $gte: dayStart, $lte: dayEnd } }),
      Attendance.countDocuments({ date: { $gte: dayStart, $lte: dayEnd }, status: 'present' }),
    ]);
    dailyData.push({ day: DAYS[dayStart.getDay()], pct: dTotal > 0 ? Math.round((dPresent / dTotal) * 100) : 0 });
  }

  const classes = (await Class.find({}).lean()) as Array<{ _id: unknown; department?: string }>;
  const deptMap: Record<string, { total: number; present: number }> = {};
  for (const cls of classes) {
    const dept = cls.department || 'General';
    const students = (await Student.find({ classId: cls._id }).lean()) as Array<{ _id: unknown }>;
    const stuIds = students.map((s) => s._id);
    const [cTotal, cPresent] = await Promise.all([
      Attendance.countDocuments({ studentId: { $in: stuIds } }),
      Attendance.countDocuments({ studentId: { $in: stuIds }, status: 'present' }),
    ]);
    if (!deptMap[dept]) deptMap[dept] = { total: 0, present: 0 };
    deptMap[dept].total += cTotal;
    deptMap[dept].present += cPresent;
  }
  const deptData = Object.entries(deptMap).map(([dept, d]) => ({
    dept,
    total: d.total,
    present: d.present,
    pct: d.total > 0 ? Math.round((d.present / d.total) * 100) : 0,
  }));

  const slots = (await Timetable.find({}).lean()) as Array<{ _id: unknown; subject?: string }>;
  const subjectMap: Record<string, { total: number; present: number; flagged: number }> = {};
  for (const slot of slots) {
    const sub = slot.subject || 'Unknown';
    const [sTotal, sPresent, sFlagged] = await Promise.all([
      Attendance.countDocuments({ timetableId: slot._id }),
      Attendance.countDocuments({ timetableId: slot._id, status: 'present' }),
      Attendance.countDocuments({ timetableId: slot._id, status: 'flagged' }),
    ]);
    if (!subjectMap[sub]) subjectMap[sub] = { total: 0, present: 0, flagged: 0 };
    subjectMap[sub].total += sTotal;
    subjectMap[sub].present += sPresent;
    subjectMap[sub].flagged += sFlagged;
  }
  const subjectData = Object.entries(subjectMap)
    .map(([subject, d]) => ({
      subject,
      pct: d.total > 0 ? Math.round((d.present / d.total) * 100) : 0,
      flagged: d.flagged,
    }))
    .sort((a, b) => b.pct - a.pct);

  const stats = [
    { label: 'Overall Attendance', value: `${overallPct}%`, color: overallPct >= 80 ? 'var(--emerald)' : overallPct >= 65 ? 'var(--amber)' : 'var(--rose)', Icon: TrendingUp },
    { label: 'Students < 75%', value: belowThreshold.toString(), color: 'var(--rose)', Icon: Users },
    { label: 'Fraud Rate', value: `${fraudRate}%`, color: 'var(--amber)', Icon: ShieldAlert },
    { label: 'Active Slots Today', value: classesToday.length.toString(), color: 'var(--accent-light)', Icon: CalendarCheck },
  ];

  return (
    <div className="layout-with-sidebar">
      <Sidebar role="admin" userName={session.user.name || 'Admin'} />
      <div className="main-content animate-fade-in">
        <div className="page-header">
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <BarChart3 size={24} style={{ color: 'var(--accent-light)' }} />
            <span>Attendance <span className="serif-accent">Analytics</span></span>
          </h1>
          <p>Institution-wide attendance trends and compliance metrics</p>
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
            <h3 style={{ marginBottom: '1rem' }}>Daily Attendance (Last 7 Days)</h3>
            <AnalyticsCharts dailyData={dailyData} />
          </div>

          <div className="card">
            <h3 style={{ marginBottom: '1.25rem' }}>Department Breakdown</h3>
            {deptData.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>No department data yet.</p>
            ) : (
              deptData.map((d) => (
                <div key={d.dept} style={{ marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                    <span style={{ fontWeight: 500 }}>{d.dept}</span>
                    <span className="mono" style={{ fontWeight: 700, color: d.pct >= 85 ? 'var(--emerald)' : d.pct >= 75 ? 'var(--amber)' : 'var(--rose)' }}>{d.pct}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${d.pct}%`, background: d.pct >= 85 ? 'var(--emerald)' : d.pct >= 75 ? 'var(--amber)' : 'var(--rose)' }} />
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{d.present}/{d.total} records</div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card" style={{ padding: 0 }}>
          <div style={{ padding: '1.15rem 1.4rem', borderBottom: '1px solid var(--glass-border)' }}>
            <h3>Subject-wise Attendance</h3>
          </div>
          <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
            {subjectData.length === 0 ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                No subject data yet. Add timetable slots and record attendance to view summaries.
              </div>
            ) : (
              <table>
                <thead>
                  <tr><th>Subject</th><th>Attendance %</th><th>Fraud Flags</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {subjectData.map((s) => (
                    <tr key={s.subject}>
                      <td style={{ fontWeight: 600 }}>{s.subject}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <div className="progress-bar" style={{ width: 100 }}>
                            <div className="progress-fill" style={{ width: `${s.pct}%`, background: s.pct >= 85 ? 'var(--emerald)' : s.pct >= 75 ? 'var(--amber)' : 'var(--rose)' }} />
                          </div>
                          <span className="mono" style={{ fontWeight: 700 }}>{s.pct}%</span>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${s.flagged > 3 ? 'badge-danger' : s.flagged > 0 ? 'badge-warning' : 'badge-success'}`}>
                          {s.flagged} flags
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${s.pct >= 85 ? 'badge-success' : s.pct >= 75 ? 'badge-warning' : 'badge-danger'}`}>
                          {s.pct >= 85 ? 'Excellent' : s.pct >= 75 ? 'Satisfactory' : 'Critical'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
