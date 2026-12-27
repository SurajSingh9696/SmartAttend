'use client';
import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Search,
  Laptop,
  Globe,
  Clock,
  RefreshCw,
} from 'lucide-react';

interface FraudEntry {
  id: string;
  student: string;
  rollNo: string;
  class: string;
  date: string;
  time: string;
  reason: string;
  risk: number;
  deviceId: string;
  ipAddress: string;
  status: 'flagged' | 'present' | 'rejected';
}

interface FraudStats {
  totalToday: number;
  pending: number;
  resolved: number;
  avgRisk: number;
}

export default function FraudManager() {
  const [flags, setFlags] = useState<FraudEntry[]>([]);
  const [stats, setStats] = useState<FraudStats>({ totalToday: 0, pending: 0, resolved: 0, avgRisk: 0 });
  const [filter, setFilter] = useState<'all' | 'flagged' | 'present' | 'rejected'>('flagged');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);

  const fetchFlags = useCallback(async (statusFilter: typeof filter) => {
    const res = await fetch(`/api/admin/fraud?status=${statusFilter}`);
    if (!res.ok) throw new Error('Failed to load');
    return res.json();
  }, []);

  useEffect(() => {
    let ignore = false;
    fetch(`/api/admin/fraud?status=${filter}`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load');
        return res.json();
      })
      .then((data) => {
        if (ignore) return;
        setFlags(data.flags || []);
        if (data.stats) setStats(data.stats);
      })
      .catch(() => {
        if (!ignore) toast.error('Failed to load fraud review queue');
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [filter]);

  const loadFlags = async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const data = await fetchFlags(filter);
      setFlags(data.flags || []);
      if (data.stats) setStats(data.stats);
    } catch {
      toast.error('Failed to load fraud review queue');
    } finally {
      setLoading(false);
    }
  };

  async function handleAction(id: string, action: 'approve' | 'reject') {
    setActingId(id);
    try {
      const res = await fetch('/api/admin/fraud', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Action failed');
      }
      toast.success(action === 'approve' ? 'Attendance approved and marked present' : 'Attendance rejected');
      await loadFlags(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to update record');
    } finally {
      setActingId(null);
    }
  }

  const filtered = flags.filter((f) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      f.student.toLowerCase().includes(q) ||
      f.rollNo.toLowerCase().includes(q) ||
      f.class.toLowerCase().includes(q) ||
      f.reason.toLowerCase().includes(q)
    );
  });

  return (
    <div className="main-content animate-fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <ShieldAlert size={24} style={{ color: 'var(--rose)' }} />
            <span>Fraud <span className="serif-accent">Review</span> Queue</span>
          </h1>
          <p>Investigate flagged check-ins, inspect telemetry, and override or reject attempts</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadFlags(true)}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="grid-4" style={{ marginBottom: '1.75rem' }}>
        {[
          { label: 'Flagged Today', value: stats.totalToday, color: 'var(--rose)', Icon: AlertTriangle },
          { label: 'Pending Review', value: stats.pending, color: 'var(--amber)', Icon: Clock },
          { label: 'Resolved Cases', value: stats.resolved, color: 'var(--emerald)', Icon: CheckCircle2 },
          { label: 'Average Risk', value: `${stats.avgRisk}/100`, color: 'var(--accent-light)', Icon: ShieldAlert },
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

      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            {(
              [
                { id: 'flagged', label: 'Pending Review' },
                { id: 'present', label: 'Approved' },
                { id: 'rejected', label: 'Rejected' },
                { id: 'all', label: 'All History' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                className={`btn btn-sm ${filter === t.id ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFilter(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 300 }}>
            <Search size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              className="input"
              placeholder="Search student, roll no, reason..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '2.25rem' }}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <span className="spinner" />
          <p style={{ marginTop: '0.75rem' }}>Loading flagged records...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <CheckCircle2 size={36} style={{ color: 'var(--emerald)', margin: '0 auto 0.75rem' }} />
          <h3>No Records Found</h3>
          <p style={{ marginTop: '0.25rem' }}>
            {filter === 'flagged' ? 'All flagged attendance attempts have been reviewed.' : 'No matching records for this filter.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filtered.map((f) => {
            const isPending = f.status === 'flagged';
            const riskColor = f.risk >= 70 ? 'var(--rose)' : f.risk >= 30 ? 'var(--amber)' : 'var(--emerald)';
            return (
              <div
                key={f.id}
                className="card"
                style={{
                  borderColor: isPending
                    ? f.risk >= 70
                      ? 'rgba(244, 63, 94, 0.35)'
                      : 'rgba(245, 158, 11, 0.35)'
                    : 'var(--glass-border)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                  <div style={{ flex: '1 1 280px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.45rem', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, fontSize: '1rem' }}>{f.student}</span>
                      <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{f.rollNo}</span>
                      <span className={`badge ${f.risk >= 70 ? 'badge-danger' : f.risk >= 30 ? 'badge-warning' : 'badge-success'}`}>
                        Risk: {f.risk}/100
                      </span>
                      <span className={`badge ${f.status === 'flagged' ? 'badge-warning' : f.status === 'present' ? 'badge-success' : 'badge-danger'}`}>
                        {f.status === 'flagged' ? 'Pending Review' : f.status === 'present' ? 'Approved' : 'Rejected'}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.86rem', color: 'var(--rose)', marginBottom: '0.6rem', fontWeight: 500 }}>
                      {f.reason}
                    </div>

                    <div style={{ display: 'flex', gap: '1.25rem', fontSize: '0.78rem', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                      <span>{f.class}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Clock size={13} /> {f.date} at {f.time}
                      </span>
                      <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Laptop size={13} /> {f.deviceId.slice(0, 14)}
                      </span>
                      <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Globe size={13} /> {f.ipAddress}
                      </span>
                    </div>
                  </div>

                  {isPending && (
                    <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn btn-success btn-sm"
                        disabled={actingId === f.id}
                        onClick={() => handleAction(f.id, 'approve')}
                      >
                        <CheckCircle2 size={14} /> Approve
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={actingId === f.id}
                        onClick={() => handleAction(f.id, 'reject')}
                      >
                        <XCircle size={14} /> Reject
                      </button>
                    </div>
                  )}
                </div>

                <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', flexShrink: 0 }}>Risk score</span>
                  <div className="progress-bar" style={{ flex: 1 }}>
                    <div className="progress-fill" style={{ width: `${f.risk}%`, background: riskColor }} />
                  </div>
                  <span className="mono" style={{ fontSize: '0.75rem', fontWeight: 700, color: riskColor }}>{f.risk}%</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
