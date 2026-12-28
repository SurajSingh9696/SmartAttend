'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import Papa from 'papaparse';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { BarChart3, Download, BookOpen, CheckCircle2, AlertTriangle, TrendingUp, ArrowRight } from 'lucide-react';
import { useThemePalette } from '@/lib/useThemePalette';

interface ReportItem {
  id: string;
  subject: string;
  className: string;
  department: string;
  day: string;
  time: string;
  room: string;
  enrolled: number;
  today: { present: number; flagged: number; absent: number; pct: number };
  overall: { totalRecords: number; present: number; flagged: number; rejected: number; pct: number };
}

export default function TeacherReportsView() {
  const palette = useThemePalette();
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [summary, setSummary] = useState({ totalSlots: 0, totalPresent: 0, totalFlagged: 0, avgRate: 0 });
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState('all');

  useEffect(() => {
    fetch('/api/teacher/reports')
      .then((res) => res.json())
      .then((data) => {
        setReports(data.reports || []);
        if (data.summary) setSummary(data.summary);
      })
      .catch(() => toast.error('Failed to load attendance reports'))
      .finally(() => setLoading(false));
  }, []);

  const classOptions = Array.from(new Set(reports.map((r) => r.className)));
  const filtered = selectedClass === 'all' ? reports : reports.filter((r) => r.className === selectedClass);

  const exportCSV = () => {
    if (filtered.length === 0) {
      toast.error('No report rows to export');
      return;
    }
    const rows = filtered.map((r) => ({
      Subject: r.subject,
      Class: r.className,
      Day: r.day,
      Time: r.time,
      Room: r.room,
      Enrolled: r.enrolled,
      TodayPresent: r.today.present,
      TodayPct: `${r.today.pct}%`,
      OverallPresent: r.overall.present,
      OverallTotal: r.overall.totalRecords,
      OverallPct: `${r.overall.pct}%`,
      Flagged: r.overall.flagged,
    }));
    const csv = Papa.unparse(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `faculty-attendance-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Report exported as CSV');
  };

  return (
    <div className="main-content animate-fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <BarChart3 size={24} style={{ color: 'var(--accent-light)' }} />
            <span>Attendance <span className="serif-accent">Reports</span></span>
          </h1>
          <p>Live subject-wise summaries across your assigned timetable slots</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <select className="select" style={{ width: 'auto', minWidth: 140 }} value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
            <option value="all">All Classes</option>
            {classOptions.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <button type="button" className="btn btn-primary btn-sm" onClick={exportCSV}>
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom: '1.75rem' }}>
        {[
          { label: 'Assigned Slots', value: summary.totalSlots, color: 'var(--accent-light)', Icon: BookOpen },
          { label: 'Confirmed Present', value: summary.totalPresent, color: 'var(--emerald)', Icon: CheckCircle2 },
          { label: 'Flagged Records', value: summary.totalFlagged, color: 'var(--amber)', Icon: AlertTriangle },
          { label: 'Overall Rate', value: `${summary.avgRate}%`, color: 'var(--cyan)', Icon: TrendingUp },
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

      {loading ? (
        <div className="card" style={{ padding: '3rem', textAlign: 'center' }}>
          <span className="spinner" />
          <p style={{ marginTop: '0.75rem' }}>Aggregating attendance records...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ padding: '3rem', textAlign: 'center' }}>
          <BookOpen size={36} style={{ color: 'var(--text-muted)', margin: '0 auto 0.75rem' }} />
          <h3>No Assigned Classes Found</h3>
          <p style={{ marginTop: '0.25rem' }}>Once classes are assigned to you in the timetable, reports will appear here.</p>
        </div>
      ) : (
        <>
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>Attendance Rate by Subject</h3>
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={filtered.map((r) => ({ name: `${r.subject} (${r.className})`, rate: r.overall.pct }))} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: palette.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fill: palette.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: palette.cursor }}
                    contentStyle={{
                      background: palette.tooltipBg,
                      border: `1px solid ${palette.tooltipBorder}`,
                      borderRadius: '8px',
                      color: palette.textPrimary,
                      fontSize: '0.82rem',
                    }}
                  />
                  <Bar dataKey="rate" fill={palette.bar} radius={[5, 5, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {filtered.map((r) => {
              const pct = r.overall.totalRecords > 0 ? r.overall.pct : r.today.pct;
              return (
                <div key={r.id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.9rem' }}>
                    <div>
                      <h3 style={{ fontSize: '1.05rem' }}>{r.subject}</h3>
                      <p className="mono" style={{ margin: '0.2rem 0 0', fontSize: '0.78rem' }}>
                        {r.className} &middot; {r.day} &middot; {r.time} &middot; Room {r.room}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <span className={`badge ${pct >= 85 ? 'badge-success' : pct >= 75 ? 'badge-warning' : r.overall.totalRecords === 0 ? 'badge-info' : 'badge-danger'}`}>
                        {r.overall.totalRecords === 0 ? 'No sessions yet' : `${pct}% overall`}
                      </span>
                      <Link href={`/teacher/class/${r.id}`} className="btn btn-secondary btn-sm">
                        Live View <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', marginBottom: '0.75rem', fontSize: '0.84rem' }}>
                    <span style={{ color: 'var(--emerald)', fontWeight: 600 }}>Present: {r.overall.present}</span>
                    <span style={{ color: 'var(--amber)', fontWeight: 600 }}>Flagged: {r.overall.flagged}</span>
                    <span style={{ color: 'var(--rose)', fontWeight: 600 }}>Rejected: {r.overall.rejected}</span>
                    <span style={{ color: 'var(--text-muted)' }}>Enrolled: {r.enrolled}</span>
                  </div>

                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${pct}%`,
                        background: pct >= 85 ? 'var(--emerald)' : pct >= 75 ? 'var(--amber)' : 'var(--rose)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
