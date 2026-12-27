'use client';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Building2, Search, CheckCircle2, Ban } from 'lucide-react';

interface CollegeRecord {
  _id: string;
  name: string;
  email: string;
  isActive: boolean;
  createdAt: string;
  collegeProfile?: {
    code?: string;
    contactPhone?: string;
    area?: string;
    programs?: Array<{ degree: string; branches: string[] }>;
  };
}

export default function CollegesManager() {
  const [colleges, setColleges] = useState<CollegeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [confirmTarget, setConfirmTarget] = useState<CollegeRecord | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchColleges = async () => {
    try {
      const res = await fetch('/api/superadmin/colleges');
      if (res.ok) {
        const data = await res.json();
        setColleges(data.colleges || []);
      } else {
        toast.error('Failed to load institutions');
      }
    } catch {
      toast.error('Network error loading colleges');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;
    fetch('/api/superadmin/colleges')
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed');
        const data = await res.json();
        if (!ignore) setColleges(data.colleges || []);
      })
      .catch(() => {
        if (!ignore) toast.error('Failed to load institutions');
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  const handleConfirmToggle = async () => {
    if (!confirmTarget) return;
    const nextActive = !confirmTarget.isActive;
    setUpdatingId(confirmTarget._id);
    try {
      const res = await fetch(`/api/superadmin/colleges/${confirmTarget._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: nextActive }),
      });
      if (res.ok) {
        toast.success(`${confirmTarget.name} ${nextActive ? 'activated' : 'suspended'}`);
        setConfirmTarget(null);
        fetchColleges();
      } else {
        toast.error('Failed to update institution status');
      }
    } catch {
      toast.error('Network error updating status');
    } finally {
      setUpdatingId(null);
    }
  };

  const formatPrograms = (programs?: Array<{ degree: string; branches: string[] }>) => {
    if (!programs || programs.length === 0) return '—';
    return programs
      .map((p) => `${p.degree}${p.branches?.length ? ` (${p.branches.join(', ')})` : ''}`)
      .join(' | ');
  };

  const filtered = colleges.filter((c) => {
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && c.isActive) ||
      (statusFilter === 'suspended' && !c.isActive);
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.name?.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q) ||
      c.collegeProfile?.code?.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  if (loading) {
    return (
      <div className="card" style={{ padding: '3rem', textAlign: 'center' }}>
        <span className="spinner" />
        <p style={{ marginTop: '0.75rem' }}>Loading institutions...</p>
      </div>
    );
  }

  return (
    <>
      <div className="card" style={{ padding: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', padding: '1.25rem 1.4rem', borderBottom: '1px solid var(--glass-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Building2 size={18} style={{ color: 'var(--accent-light)' }} />
            <h3 style={{ margin: 0 }}>Registered Colleges</h3>
            <span className="badge badge-accent">{filtered.length}</span>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '0.35rem' }}>
              {(['all', 'active', 'suspended'] as const).map((s) => (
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
            <div style={{ position: 'relative', minWidth: 200 }}>
              <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                className="input"
                placeholder="Search name, code, email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: '2.1rem', paddingTop: '0.45rem', paddingBottom: '0.45rem' }}
              />
            </div>
          </div>
        </div>

        <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
          <table>
            <thead>
              <tr>
                <th>Institution</th>
                <th>Code</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Area</th>
                <th>Programs</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                    No matching institutions found.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c._id}>
                    <td style={{ fontWeight: 600 }}>{c.name}</td>
                    <td className="mono" style={{ fontSize: '0.8rem' }}>{c.collegeProfile?.code || '—'}</td>
                    <td style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{c.email}</td>
                    <td className="mono" style={{ fontSize: '0.8rem' }}>{c.collegeProfile?.contactPhone || '—'}</td>
                    <td>{c.collegeProfile?.area || '—'}</td>
                    <td style={{ minWidth: 200, fontSize: '0.82rem' }}>{formatPrograms(c.collegeProfile?.programs)}</td>
                    <td>
                      <span className={`badge ${c.isActive ? 'badge-success' : 'badge-danger'}`}>
                        {c.isActive ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {new Date(c.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => setConfirmTarget(c)}
                        className={`btn btn-sm ${c.isActive ? 'btn-danger' : 'btn-success'}`}
                      >
                        {c.isActive ? <><Ban size={13} /> Suspend</> : <><CheckCircle2 size={13} /> Activate</>}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {confirmTarget && (
        <div className="modal-overlay" onClick={() => setConfirmTarget(null)}>
          <div className="modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginBottom: '0.5rem' }}>
              {confirmTarget.isActive ? 'Suspend Institution' : 'Activate Institution'}
            </h3>
            <p style={{ fontSize: '0.86rem', marginBottom: '1.25rem' }}>
              Are you sure you want to {confirmTarget.isActive ? 'suspend' : 'activate'}{' '}
              <strong>{confirmTarget.name}</strong>?
            </p>
            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setConfirmTarget(null)}>Cancel</button>
              <button
                type="button"
                className={`btn ${confirmTarget.isActive ? 'btn-danger' : 'btn-success'}`}
                disabled={updatingId === confirmTarget._id}
                onClick={handleConfirmToggle}
              >
                {confirmTarget.isActive ? 'Confirm Suspend' : 'Confirm Activate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
