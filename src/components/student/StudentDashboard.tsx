'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  Info,
  BookOpen,
  CheckCircle2,
  XCircle,
  TrendingUp,
  ArrowRight,
  Calendar,
  ShieldCheck,
} from 'lucide-react';

interface ClassSlot {
  id: string;
  subject: string;
  room: string;
  startTime: string;
  endTime: string;
  status: 'active' | 'upcoming' | 'completed';
  windowOpen: boolean;
  alreadyMarked: boolean;
}

interface DashboardData {
  classes: ClassSlot[];
  stats: { total: number; present: number; absent: number; flagged: number; percentage: number };
  trustScore: number;
  studentId: string;
}

export default function StudentDashboard({ userName }: { userName: string }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    fetch('/api/student/dashboard')
      .then((r) => r.json())
      .then(setData)
      .catch(() => toast.error('Failed to load schedule'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      fetch('/api/student/dashboard')
        .then((r) => r.json())
        .then(setData)
        .catch(() => {});
    }, 60000);
    return () => clearInterval(t);
  }, []);

  const trustScore = data?.trustScore ?? 100;
  const trustClass = trustScore >= 80 ? '' : trustScore >= 50 ? 'medium' : 'low';
  const activeClass = data?.classes?.find((c) => c.status === 'active' && !c.alreadyMarked);

  if (loading) {
    return (
      <div className="main-content animate-fade-in">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', flexDirection: 'column', gap: '1rem' }}>
          <span className="spinner" style={{ width: 28, height: 28 }} />
          <p>Loading your portal...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="main-content animate-fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1>
            Good {now.getHours() < 12 ? 'Morning' : now.getHours() < 17 ? 'Afternoon' : 'Evening'},{' '}
            <span className="serif-accent">{userName.split(' ')[0]}</span>
          </h1>
          <p>Your daily timetable and attendance verification ledger</p>
        </div>
        <div style={{ textAlign: 'left' }}>
          <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {now.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' })}
          </div>
          <div className="mono" style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--accent-light)' }}>
            {now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>
        </div>
      </div>

      {activeClass && (
        <div
          className="card"
          style={{
            borderColor: 'rgba(16, 185, 129, 0.35)',
            marginBottom: '1.75rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
                <div className="live-dot" />
                <span className="badge badge-success">WINDOW OPEN</span>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Ready for verification</span>
              </div>
              <h2 style={{ fontSize: '1.3rem', marginBottom: '0.2rem' }}>{activeClass.subject}</h2>
              <p className="mono" style={{ margin: 0, fontSize: '0.82rem' }}>
                Room {activeClass.room} &middot; {activeClass.startTime} – {activeClass.endTime}
              </p>
            </div>
            <Link href={`/student/attendance/${activeClass.id}`} className="btn btn-primary btn-lg">
              Mark Attendance <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      )}

      <div className="grid-4" style={{ marginBottom: '1.75rem' }}>
        {[
          { label: 'Total Lectures', value: data?.stats?.total ?? 0, color: 'var(--accent-light)', Icon: BookOpen },
          { label: 'Present', value: data?.stats?.present ?? 0, color: 'var(--emerald)', Icon: CheckCircle2 },
          { label: 'Absent', value: data?.stats?.absent ?? 0, color: 'var(--rose)', Icon: XCircle },
          { label: 'Attendance %', value: `${data?.stats?.percentage ?? 0}%`, color: (data?.stats?.percentage ?? 0) >= 75 ? 'var(--emerald)' : 'var(--rose)', Icon: TrendingUp },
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

      <div className="grid-sidebar-split">
        <div className="card">
          <h3 style={{ marginBottom: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={17} style={{ color: 'var(--accent-light)' }} /> Today&apos;s Schedule
          </h3>
          {!data?.classes?.length ? (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>
              No classes scheduled for today.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {data.classes.map((cls) => (
                <div
                  key={cls.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.85rem',
                    padding: '1rem',
                    borderRadius: 'var(--radius-md)',
                    background: cls.status === 'active' ? 'var(--accent-glow)' : 'var(--glass)',
                    border: `1px solid ${cls.status === 'active' ? 'rgba(59, 130, 246, 0.3)' : 'var(--glass-border)'}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flex: '1 1 200px', minWidth: 0 }}>
                    <div
                      style={{
                        width: 4,
                        height: 42,
                        borderRadius: 2,
                        flexShrink: 0,
                        background: cls.alreadyMarked ? 'var(--emerald)' : cls.status === 'active' ? 'var(--accent)' : 'var(--border-strong)',
                      }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{cls.subject}</div>
                      <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        Room {cls.room} &middot; {cls.startTime} – {cls.endTime}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                    <span className={`badge ${cls.alreadyMarked ? 'badge-success' : cls.status === 'active' ? 'badge-success' : 'badge-info'}`}>
                      {cls.alreadyMarked ? (
                        <><CheckCircle2 size={12} /> Marked</>
                      ) : cls.status === 'active' ? (
                        'Live'
                      ) : (
                        'Upcoming'
                      )}
                    </span>
                    {cls.status === 'active' && !cls.alreadyMarked && (
                      <Link href={`/student/attendance/${cls.id}`} className="btn btn-primary btn-sm">
                        Verify <ArrowRight size={13} />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="card" style={{ textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.5rem' }}>
              <ShieldCheck size={14} /> Trust Score
            </div>
            <div className={`trust-score ${trustClass}`}>{trustScore}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>out of 100</div>
            <div className="progress-bar" style={{ marginTop: '0.85rem' }}>
              <div
                className="progress-fill"
                style={{
                  width: `${trustScore}%`,
                  background: trustScore >= 80 ? 'var(--emerald)' : trustScore >= 50 ? 'var(--amber)' : 'var(--rose)',
                }}
              />
            </div>
          </div>

          <div className="alert alert-info">
            <Info size={16} style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent-light)' }} />
            <div style={{ fontSize: '0.82rem' }}>
              Attendance runs through the 7-layer verification pipeline on your registered device.
            </div>
          </div>

          <Link href="/student/history" className="btn btn-secondary" style={{ width: '100%' }}>
            View Attendance Ledger <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
