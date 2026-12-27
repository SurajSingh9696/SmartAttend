'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Minus,
  Users2,
  QrCode,
  Radio,
  X,
} from 'lucide-react';

interface LiveEntry {
  id: string;
  name: string;
  rollNo: string;
  time: string;
  status: 'present' | 'flagged' | 'rejected' | 'absent';
  riskScore: number;
  reason?: string;
}

interface SlotInfo {
  subject: string;
  room: string;
  startTime: string;
  endTime: string;
  className: string;
  totalStudents: number;
  attendanceWindowOpen: boolean;
}

export default function LiveClassView({ classId }: { classId: string }) {
  const router = useRouter();
  const [feed, setFeed] = useState<LiveEntry[]>([]);
  const [filter, setFilter] = useState<'all' | 'flagged'>('all');
  const [slotInfo, setSlotInfo] = useState<SlotInfo | null>(null);
  const [togglingWindow, setTogglingWindow] = useState(false);

  const [showQR, setShowQR] = useState(false);
  const [qrData, setQrData] = useState<string | null>(null);
  const [qrCountdown, setQrCountdown] = useState(15);
  const [qrIntervalSec, setQrIntervalSec] = useState(15);
  const qrTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchSlotInfo = useCallback(async () => {
    try {
      const res = await fetch(`/api/timetable/${classId}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.slot) setSlotInfo(data.slot);
      }
    } catch {
      console.error('Failed to load slot info');
    }
  }, [classId]);

  const fetchFeed = useCallback(async () => {
    try {
      const res = await fetch(`/api/teacher/live-feed?timetableId=${classId}`);
      if (!res.ok) return;
      const data = await res.json();
      setFeed(data.feed || []);
    } catch {
      console.error('Failed to fetch live feed');
    }
  }, [classId]);

  useEffect(() => {
    let ignore = false;
    const loadSlot = async () => {
      try {
        const res = await fetch(`/api/timetable/${classId}`);
        if (res.ok && !ignore) {
          const data = await res.json();
          if (data?.slot) setSlotInfo(data.slot);
        }
      } catch {
        console.error('Failed to load slot info');
      }
    };
    const loadFeed = async () => {
      try {
        const res = await fetch(`/api/teacher/live-feed?timetableId=${classId}`);
        if (res.ok && !ignore) {
          const data = await res.json();
          setFeed(data.feed || []);
        }
      } catch {
        console.error('Failed to fetch live feed');
      }
    };
    void loadSlot();
    void loadFeed();
    const t = setInterval(() => void loadFeed(), 3000);
    return () => {
      ignore = true;
      clearInterval(t);
    };
  }, [classId]);

  const fetchQR = useCallback(async () => {
    try {
      const res = await fetch(`/api/qr/generate?timetableId=${classId}`);
      if (!res.ok) {
        setQrData(null);
        return null;
      }
      const data = await res.json();
      setQrData(data.qrData);
      const interval = data.refreshIn || 15;
      setQrIntervalSec(interval);
      setQrCountdown(interval);
      return interval;
    } catch {
      return null;
    }
  }, [classId]);

  useEffect(() => {
    if (!showQR) {
      if (qrTimerRef.current) clearInterval(qrTimerRef.current);
      return;
    }
    let mounted = true;
    const initQR = async () => {
      try {
        const res = await fetch(`/api/qr/generate?timetableId=${classId}`);
        if (!mounted) return;
        if (!res.ok) {
          setQrData(null);
          return;
        }
        const data = await res.json();
        if (!mounted) return;
        setQrData(data.qrData);
        const interval = data.refreshIn || 15;
        setQrIntervalSec(interval);
        setQrCountdown(interval);
      } catch {
        if (mounted) setQrData(null);
      }
    };
    void initQR();
    qrTimerRef.current = setInterval(() => {
      if (!mounted) return;
      setQrCountdown((prev) => {
        if (prev <= 1) {
          void fetchQR();
          return qrIntervalSec;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      mounted = false;
      if (qrTimerRef.current) clearInterval(qrTimerRef.current);
    };
  }, [showQR, classId, fetchQR, qrIntervalSec]);

  async function handleToggleWindow() {
    if (!slotInfo) return;
    setTogglingWindow(true);
    try {
      const nextOpen = !slotInfo.attendanceWindowOpen;
      const res = await fetch(`/api/timetable/${classId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toggleWindow: nextOpen, durationMinutes: 20 }),
      });
      if (!res.ok) throw new Error('Failed');
      toast.success(nextOpen ? 'Attendance window opened for 20 minutes' : 'Attendance window closed');
      await fetchSlotInfo();
    } catch {
      toast.error('Could not update attendance window');
    } finally {
      setTogglingWindow(false);
    }
  }

  async function handleAction(id: string, action: 'approve' | 'reject') {
    try {
      const res = await fetch('/api/teacher/attendance-action', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recordId: id, action }),
      });
      if (res.ok) {
        toast.success(`Attendance ${action === 'approve' ? 'approved' : 'rejected'}`);
        fetchFeed();
      } else {
        toast.error('Action failed');
      }
    } catch {
      toast.error('Network error');
    }
  }

  const displayed = filter === 'flagged' ? feed.filter((e) => e.status === 'flagged') : feed;
  const present = feed.filter((e) => e.status === 'present').length;
  const flagged = feed.filter((e) => e.status === 'flagged').length;
  const total = slotInfo?.totalStudents ?? present + flagged;

  return (
    <div className="main-content animate-fade-in">
      <div className="page-header">
        <button
          type="button"
          onClick={() => router.back()}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            marginBottom: '0.75rem',
            fontSize: '0.85rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
          }}
        >
          <ArrowLeft size={15} /> Back to Dashboard
        </button>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0 }}>
                Live <span className="serif-accent">Attendance</span> Feed
              </h1>
              {slotInfo?.attendanceWindowOpen ? (
                <span className="badge badge-success">
                  <span className="live-dot" style={{ width: 6, height: 6 }} /> WINDOW OPEN
                </span>
              ) : (
                <span className="badge badge-neutral">WINDOW CLOSED</span>
              )}
            </div>
            {slotInfo && (
              <p className="mono" style={{ margin: '0.35rem 0 0', fontSize: '0.82rem' }}>
                {slotInfo.subject} &middot; {slotInfo.className} &middot; Room {slotInfo.room} &middot; {slotInfo.startTime}–{slotInfo.endTime}
              </p>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={togglingWindow || !slotInfo}
              onClick={handleToggleWindow}
            >
              <Radio size={14} /> {slotInfo?.attendanceWindowOpen ? 'Close Window' : 'Open Window (20m)'}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={!slotInfo?.attendanceWindowOpen}
              onClick={() => setShowQR(true)}
            >
              <QrCode size={14} /> Project QR
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
        {[
          { label: 'Total Enrolled', value: total, color: 'var(--accent-light)', Icon: Users2 },
          { label: 'Present', value: present, color: 'var(--emerald)', Icon: CheckCircle2 },
          { label: 'Absent', value: Math.max(0, total - present - flagged), color: 'var(--text-muted)', Icon: Minus },
          { label: 'Flagged', value: flagged, color: 'var(--amber)', Icon: AlertTriangle },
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

      {/* Progress */}
      {total > 0 && (
        <div className="card" style={{ marginBottom: '1.5rem', padding: '1rem 1.4rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            <span>Attendance Progress (auto-refreshes every 3s)</span>
            <span className="mono">{Math.round((present / total) * 100)}% ({present}/{total})</span>
          </div>
          <div className="progress-bar" style={{ height: 8 }}>
            <div className="progress-fill" style={{ width: `${Math.min(100, (present / total) * 100)}%`, background: 'var(--emerald)' }} />
          </div>
        </div>
      )}

      {/* Feed */}
      <div className="card" style={{ padding: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', padding: '1.15rem 1.4rem', borderBottom: '1px solid var(--glass-border)' }}>
          <h3>Student Check-ins</h3>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button id="live-filter-all" type="button" className={`btn btn-sm ${filter === 'all' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter('all')}>
              All ({feed.length})
            </button>
            <button id="live-filter-flagged" type="button" className={`btn btn-sm ${filter === 'flagged' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter('flagged')}>
              <AlertTriangle size={13} /> Flagged ({flagged})
            </button>
          </div>
        </div>
        <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
          {displayed.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              {filter === 'flagged' ? 'No flagged check-ins for this lecture.' : 'No check-ins recorded yet.'}
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Roll No</th>
                  <th>Time</th>
                  <th>Status</th>
                  <th>Risk Score</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {displayed.map((e) => (
                  <tr key={e.id}>
                    <td style={{ fontWeight: 600 }}>{e.name}</td>
                    <td className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{e.rollNo}</td>
                    <td className="mono" style={{ fontSize: '0.8rem' }}>{e.time}</td>
                    <td>
                      <span className={`badge ${e.status === 'present' ? 'badge-success' : e.status === 'flagged' ? 'badge-warning' : 'badge-danger'}`}>
                        {e.status}
                      </span>
                      {e.reason && <div style={{ fontSize: '0.73rem', color: 'var(--amber)', marginTop: 3 }}>{e.reason}</div>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div className="progress-bar" style={{ width: 60 }}>
                          <div className="progress-fill" style={{ width: `${e.riskScore}%`, background: e.riskScore < 30 ? 'var(--emerald)' : e.riskScore < 60 ? 'var(--amber)' : 'var(--rose)' }} />
                        </div>
                        <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{e.riskScore}</span>
                      </div>
                    </td>
                    <td>
                      {e.status === 'flagged' && (
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button type="button" className="btn btn-success btn-sm" onClick={() => handleAction(e.id, 'approve')}>
                            <CheckCircle2 size={13} /> Approve
                          </button>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => handleAction(e.id, 'reject')}>
                            <XCircle size={13} /> Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Classroom QR Projector Modal */}
      {showQR && (
        <div className="modal-overlay" onClick={() => setShowQR(false)}>
          <div className="modal-card" style={{ maxWidth: 400, textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0 }}>Classroom QR Credential</h3>
              <button type="button" onClick={() => setShowQR(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <p style={{ fontSize: '0.82rem', marginBottom: '1rem' }}>
              {slotInfo?.subject} &middot; {slotInfo?.className}
            </p>
            {qrData ? (
              <>
                <div style={{ display: 'inline-block', background: '#ffffff', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                  <QRCodeSVG value={qrData} size={220} level="M" />
                </div>
                <div className="qr-timer">Rotating automatically in</div>
                <div className="qr-countdown" style={{ color: qrCountdown <= 5 ? 'var(--rose)' : 'var(--accent-light)' }}>
                  {qrCountdown}s
                </div>
              </>
            ) : (
              <div style={{ padding: '2rem', color: 'var(--text-muted)' }}>
                Window closed or unable to generate QR.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
