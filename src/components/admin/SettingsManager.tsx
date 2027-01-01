'use client';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Building2, Clock, QrCode, MapPin, ShieldAlert, Save, Settings, Pencil, X } from 'lucide-react';

interface CollegeProfileData {
  name?: string;
  email?: string;
  collegeProfile?: {
    code?: string;
    contactEmail?: string;
    contactPhone?: string;
    area?: string;
    programs?: Array<{ degree: string; branches: string[] }>;
  };
}

export default function SettingsManager() {
  const [collegeProfile, setCollegeProfile] = useState<CollegeProfileData | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', code: '', contactEmail: '', contactPhone: '', area: '' });
  const [loadingSettings, setLoadingSettings] = useState(true);

  const [windowBefore, setWindowBefore] = useState(10);
  const [windowAfter, setWindowAfter] = useState(5);
  const [geoRadius, setGeoRadius] = useState(100);
  const [qrInterval, setQrInterval] = useState(15);
  const [riskThreshold, setRiskThreshold] = useState(30);
  const [fraudThreshold, setFraudThreshold] = useState(70);
  const [vpnBlocking, setVpnBlocking] = useState(true);
  const [faceRequired, setFaceRequired] = useState(true);
  const [campusLat, setCampusLat] = useState(28.7041);
  const [campusLng, setCampusLng] = useState(77.1025);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [profRes, setRes] = await Promise.all([
          fetch('/api/admin/college-profile'),
          fetch('/api/admin/settings'),
        ]);
        if (profRes.ok) {
          const data = await profRes.json();
          setCollegeProfile(data.college);
          setProfileForm({
            name: data.college?.name || '',
            code: data.college?.collegeProfile?.code || '',
            contactEmail: data.college?.collegeProfile?.contactEmail || data.college?.email || '',
            contactPhone: data.college?.collegeProfile?.contactPhone || '',
            area: data.college?.collegeProfile?.area || '',
          });
        }
        if (setRes.ok) {
          const data = await setRes.json();
          const s = data.settings;
          if (s) {
            setWindowBefore(s.windowBefore ?? 10);
            setWindowAfter(s.windowAfter ?? 5);
            setGeoRadius(s.geoRadius ?? 100);
            setQrInterval(s.qrInterval ?? 15);
            setRiskThreshold(s.riskThreshold ?? 30);
            setFraudThreshold(s.fraudThreshold ?? 70);
            setVpnBlocking(s.vpnBlocking ?? true);
            setFaceRequired(s.faceRequired ?? true);
            setCampusLat(s.campusLat ?? 28.7041);
            setCampusLng(s.campusLng ?? 77.1025);
          }
        }
      } catch {
        toast.error('Failed to load system configuration');
      } finally {
        setProfileLoading(false);
        setLoadingSettings(false);
      }
    };
    load();
  }, []);

  const formatPrograms = (programs?: Array<{ degree: string; branches: string[] }>) => {
    if (!programs || programs.length === 0) return '—';
    return programs
      .map((p) => `${p.degree}${p.branches?.length ? ` (${p.branches.join(', ')})` : ''}`)
      .join(' | ');
  };

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch('/api/admin/college-profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update profile');
      setCollegeProfile(data.college);
      setEditingProfile(false);
      toast.success('Institution profile updated');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setSavingProfile(false);
    }
  }

  async function save() {
    if (fraudThreshold <= riskThreshold) {
      toast.error('Fraud threshold must be higher than suspicious threshold');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          windowBefore,
          windowAfter,
          geoRadius,
          qrInterval,
          riskThreshold,
          fraudThreshold,
          vpnBlocking,
          faceRequired,
          campusLat,
          campusLng,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to save settings');
      }
      toast.success('Settings saved and synchronized with automation engine');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error saving settings');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="main-content animate-fade-in">
      <div className="page-header">
        <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          <Settings size={24} style={{ color: 'var(--accent-light)' }} />
          <span>System <span className="serif-accent">Settings</span></span>
        </h1>
        <p>Configure automation windows, geo-fencing, QR rotation, and fraud risk thresholds</p>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Building2 size={18} style={{ color: 'var(--accent-light)' }} /> Institution Profile
          </h3>
          {!profileLoading && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setEditingProfile((prev) => !prev)}
            >
              {editingProfile ? <><X size={13} /> Cancel</> : <><Pencil size={13} /> Edit Profile</>}
            </button>
          )}
        </div>
        {profileLoading ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Loading institution profile...</div>
        ) : editingProfile ? (
          <form onSubmit={saveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div className="grid-3" style={{ gap: '0.75rem' }}>
              <div className="form-group">
                <label className="form-label">College Name</label>
                <input className="input" required value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">College Code</label>
                <input className="input mono" value={profileForm.code} onChange={(e) => setProfileForm({ ...profileForm, code: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Email</label>
                <input className="input" type="email" value={profileForm.contactEmail} onChange={(e) => setProfileForm({ ...profileForm, contactEmail: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Phone</label>
                <input className="input mono" value={profileForm.contactPhone} onChange={(e) => setProfileForm({ ...profileForm, contactPhone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Campus Area</label>
                <input className="input" value={profileForm.area} onChange={(e) => setProfileForm({ ...profileForm, area: e.target.value })} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingProfile}>
                {savingProfile ? <><span className="spinner" /> Saving...</> : <><Save size={14} /> Save Profile</>}
              </button>
            </div>
          </form>
        ) : (
          <div className="grid-3">
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>College Name</div>
              <div style={{ fontWeight: 600, marginTop: '0.2rem' }}>{collegeProfile?.name || '—'}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>College Code</div>
              <div className="mono" style={{ fontWeight: 600, marginTop: '0.2rem' }}>{collegeProfile?.collegeProfile?.code || '—'}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>College Email</div>
              <div style={{ fontWeight: 600, marginTop: '0.2rem', wordBreak: 'break-word' }}>{collegeProfile?.collegeProfile?.contactEmail || collegeProfile?.email || '—'}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Contact Phone</div>
              <div className="mono" style={{ fontWeight: 600, marginTop: '0.2rem' }}>{collegeProfile?.collegeProfile?.contactPhone || '—'}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Campus Area</div>
              <div style={{ fontWeight: 600, marginTop: '0.2rem' }}>{collegeProfile?.collegeProfile?.area || '—'}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Programs & Branches</div>
              <div style={{ fontWeight: 600, marginTop: '0.2rem', fontSize: '0.85rem' }}>{formatPrograms(collegeProfile?.collegeProfile?.programs)}</div>
            </div>
          </div>
        )}
      </div>

      {loadingSettings ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <span className="spinner" />
          <p style={{ marginTop: '0.75rem' }}>Loading policy parameters...</p>
        </div>
      ) : (
        <>
          <div className="grid-2">
            {/* Attendance Window */}
            <div className="card">
              <h3 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Clock size={18} style={{ color: 'var(--accent-light)' }} /> Attendance Window
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                <div className="form-group">
                  <label className="form-label">Open Before Class Start (minutes)</label>
                  <input className="input mono" type="number" min={0} max={60} value={windowBefore} onChange={e => setWindowBefore(+e.target.value)} />
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Opens {windowBefore} minutes prior to scheduled lecture start.
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Close After Class Start (minutes)</label>
                  <input className="input mono" type="number" min={1} max={60} value={windowAfter} onChange={e => setWindowAfter(+e.target.value)} />
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Closes {windowAfter} minutes after start; late attempts are blocked.
                  </div>
                </div>
                <div style={{ padding: '0.85rem', background: 'var(--glass)', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)', fontSize: '0.8rem' }}>
                  <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>Active Window Formula</div>
                  <div className="mono" style={{ color: 'var(--accent-light)', fontSize: '0.76rem' }}>
                    Open = startTime &minus; {windowBefore}m &middot; Close = startTime + {windowAfter}m &middot; Total = {windowBefore + windowAfter}m
                  </div>
                </div>
              </div>
            </div>

            {/* QR & Policy Settings */}
            <div className="card">
              <h3 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <QrCode size={18} style={{ color: 'var(--accent-light)' }} /> QR & Verification Policy
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                <div className="form-group">
                  <label className="form-label">QR Refresh Interval (seconds)</label>
                  <input className="input mono" type="number" min={5} max={120} value={qrInterval} onChange={e => setQrInterval(+e.target.value)} />
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Recommended: 10–15 seconds for replay prevention.
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.85rem', background: 'var(--glass)', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)', gap: '1rem' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>Require Biometric Liveness</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Enforce face & liveness verification step</div>
                  </div>
                  <button
                    type="button"
                    aria-label="Toggle biometric liveness"
                    style={{ width: 46, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer', background: faceRequired ? 'var(--emerald)' : 'var(--border-strong)', transition: 'var(--transition)', position: 'relative', flexShrink: 0 }}
                    onClick={() => setFaceRequired(!faceRequired)}
                  >
                    <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#fff', position: 'absolute', top: 3, left: faceRequired ? 25 : 3, transition: 'var(--transition)' }} />
                  </button>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.85rem', background: 'var(--glass)', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)', gap: '1rem' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>Enforce Campus Network</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Flag attendance from external or VPN IPs</div>
                  </div>
                  <button
                    type="button"
                    aria-label="Toggle VPN blocking"
                    style={{ width: 46, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer', background: vpnBlocking ? 'var(--emerald)' : 'var(--border-strong)', transition: 'var(--transition)', position: 'relative', flexShrink: 0 }}
                    onClick={() => setVpnBlocking(!vpnBlocking)}
                  >
                    <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#fff', position: 'absolute', top: 3, left: vpnBlocking ? 25 : 3, transition: 'var(--transition)' }} />
                  </button>
                </div>
              </div>
            </div>

            {/* Geo Settings */}
            <div className="card">
              <h3 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MapPin size={18} style={{ color: 'var(--accent-light)' }} /> Campus Geo-fencing
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Campus Radius (meters)</label>
                  <input className="input mono" type="number" min={20} max={2000} value={geoRadius} onChange={e => setGeoRadius(+e.target.value)} />
                  <input
                    type="range"
                    min={20}
                    max={1000}
                    value={Math.min(1000, geoRadius)}
                    onChange={e => setGeoRadius(+e.target.value)}
                    style={{ width: '100%', marginTop: '0.35rem', accentColor: 'var(--accent)' }}
                  />
                </div>
                <div className="grid-2" style={{ gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Campus Latitude</label>
                    <input className="input mono" type="number" step="0.0001" value={campusLat} onChange={e => setCampusLat(parseFloat(e.target.value) || 0)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Campus Longitude</label>
                    <input className="input mono" type="number" step="0.0001" value={campusLng} onChange={e => setCampusLng(parseFloat(e.target.value) || 0)} />
                  </div>
                </div>
                <div className="alert alert-info">
                  <MapPin size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span style={{ fontSize: '0.8rem' }}>
                    Students must check in within <strong>{geoRadius}m</strong> of ({campusLat.toFixed(4)}, {campusLng.toFixed(4)}).
                  </span>
                </div>
              </div>
            </div>

            {/* Risk Thresholds */}
            <div className="card">
              <h3 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShieldAlert size={18} style={{ color: 'var(--accent-light)' }} /> Fraud Risk Thresholds
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                <div className="form-group">
                  <label className="form-label">Suspicious Threshold (flag for review)</label>
                  <input className="input mono" type="number" min={10} max={90} value={riskThreshold} onChange={e => setRiskThreshold(+e.target.value)} />
                  <div style={{ fontSize: '0.75rem', color: 'var(--amber)' }}>
                    Score &ge; {riskThreshold} routes attempt to review queue (trust &minus;10).
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Fraud Threshold (auto reject)</label>
                  <input className="input mono" type="number" min={riskThreshold + 5} max={100} value={fraudThreshold} onChange={e => setFraudThreshold(+e.target.value)} />
                  <div style={{ fontSize: '0.75rem', color: 'var(--rose)' }}>
                    Score &ge; {fraudThreshold} automatically rejects attempt (trust &minus;30).
                  </div>
                </div>
                <div style={{ padding: '0.85rem', background: 'var(--glass)', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)', fontSize: '0.78rem', display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className="badge badge-success">0–{riskThreshold - 1} Clean</span>
                  <span className="badge badge-warning">{riskThreshold}–{fraudThreshold - 1} Suspicious</span>
                  <span className="badge badge-danger">{fraudThreshold}–100 Fraud</span>
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
            <button type="button" className="btn btn-primary btn-lg" onClick={save} disabled={saving}>
              {saving ? (
                <>
                  <span className="spinner" /> Saving Policy...
                </>
              ) : (
                <>
                  <Save size={16} /> Save & Apply Settings
                </>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
