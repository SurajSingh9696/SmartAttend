'use client';
import { useState } from 'react';
import toast from 'react-hot-toast';
import Papa from 'papaparse';
import {
  FileSpreadsheet,
  BookOpen,
  CheckCircle2,
  XCircle,
  TrendingUp,
  AlertTriangle,
  ShieldAlert,
  Search,
  Download,
} from 'lucide-react';

interface HistoryRecord {
  date: string;
  subject: string;
  time: string;
  status: string;
  riskScore: number;
  flagReason: string | null;
}

interface Props {
  history: HistoryRecord[];
  stats: {
    total: number;
    present: number;
    absent: number;
    flagged: number;
    pct: number;
  };
}

const STATUS_COLOR: Record<string, string> = {
  present: 'badge-success',
  absent: 'badge-danger',
  flagged: 'badge-warning',
  rejected: 'badge-danger',
};

export default function StudentHistoryView({ history, stats }: Props) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'present' | 'flagged' | 'absent' | 'rejected'>('all');
  const [search, setSearch] = useState('');

  const filtered = history.filter((h) => {
    const matchesStatus = statusFilter === 'all' || h.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery = !q || h.subject.toLowerCase().includes(q) || h.date.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const exportCSV = () => {
    if (filtered.length === 0) {
      toast.error('No records to export');
      return;
    }
    const csv = Papa.unparse(
      filtered.map((h) => ({
        Date: h.date,
        Subject: h.subject,
        CheckInTime: h.time,
        Status: h.status,
        RiskScore: h.riskScore,
        Note: h.flagReason || '',
      }))
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'my-attendance-ledger.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Attendance ledger exported');
  };

  return (
    <div className="main-content animate-fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <FileSpreadsheet size={24} style={{ color: 'var(--accent-light)' }} />
            <span>Attendance <span className="serif-accent">Ledger</span></span>
          </h1>
          <p>Complete personal attendance history with risk telemetry</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={exportCSV}>
          <Download size={14} /> Export CSV
        </button>
      </div>

      <div className="grid-4" style={{ marginBottom: '1.75rem' }}>
        {[
          { label: 'Total Lectures', value: stats.total, color: 'var(--accent-light)', Icon: BookOpen },
          { label: 'Present', value: stats.present, color: 'var(--emerald)', Icon: CheckCircle2 },
          { label: 'Absent', value: stats.absent, color: 'var(--rose)', Icon: XCircle },
          { label: 'Attendance %', value: `${stats.pct}%`, color: stats.pct >= 75 ? 'var(--emerald)' : 'var(--rose)', Icon: TrendingUp },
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

      {stats.pct < 75 && stats.total > 0 && (
        <div className="alert alert-warning" style={{ marginBottom: '1.25rem' }}>
          <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2, color: 'var(--amber)' }} />
          <div>
            Your attendance is below 75%. You need {Math.ceil((0.75 * stats.total - stats.present) / 0.25)} consecutive lectures to meet the institutional threshold.
          </div>
        </div>
      )}

      {stats.flagged > 0 && (
        <div className="alert alert-danger" style={{ marginBottom: '1.25rem' }}>
          <ShieldAlert size={17} style={{ flexShrink: 0, marginTop: 2, color: 'var(--rose)' }} />
          <div>
            You have {stats.flagged} flagged attendance record{stats.flagged > 1 ? 's' : ''} awaiting review.
          </div>
        </div>
      )}

      <div className="card" style={{ padding: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', padding: '1.15rem 1.4rem', borderBottom: '1px solid var(--glass-border)' }}>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {(['all', 'present', 'flagged', 'absent', 'rejected'] as const).map((s) => (
              <button
                key={s}
                type="button"
                className={`btn btn-sm ${statusFilter === s ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setStatusFilter(s)}
                style={{ textTransform: 'capitalize' }}
              >
                {s}
              </button>
            ))}
          </div>
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 260 }}>
            <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              className="input"
              placeholder="Filter subject or date..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '2.1rem', paddingTop: '0.45rem', paddingBottom: '0.45rem' }}
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            {history.length === 0
              ? 'No attendance records found yet. Attend your first lecture to view entries here.'
              : 'No records match the current filter.'}
          </div>
        ) : (
          <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Subject</th>
                  <th>Check-in Time</th>
                  <th>Status</th>
                  <th>Risk Score</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((h, i) => (
                  <tr key={i}>
                    <td style={{ color: 'var(--text-secondary)' }}>{h.date}</td>
                    <td style={{ fontWeight: 600 }}>{h.subject}</td>
                    <td className="mono" style={{ fontSize: '0.8rem' }}>{h.time}</td>
                    <td>
                      <span className={`badge ${STATUS_COLOR[h.status] || 'badge-info'}`} style={{ textTransform: 'capitalize' }}>
                        {h.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div className="progress-bar" style={{ width: 64 }}>
                          <div
                            className="progress-fill"
                            style={{
                              width: `${h.riskScore}%`,
                              background: h.riskScore < 30 ? 'var(--emerald)' : h.riskScore < 60 ? 'var(--amber)' : 'var(--rose)',
                            }}
                          />
                        </div>
                        <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{h.riskScore}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
