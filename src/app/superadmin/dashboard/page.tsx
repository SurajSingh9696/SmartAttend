import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Sidebar from '@/components/shared/Sidebar';
import { connectDB } from '@/lib/db';
import User from '@/models/User';
import Class from '@/models/Class';
import Link from 'next/link';
import { Building2, Users, Presentation, School, ChevronRight } from 'lucide-react';

export default async function SuperadminDashboard() {
  const session = await auth();
  if (!session) redirect('/login');
  if (session.user.role !== 'superadmin') redirect('/');

  await connectDB();

  const [totalColleges, totalStudents, totalTeachers, totalClasses] = await Promise.all([
    User.countDocuments({ role: 'admin' }),
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'teacher' }),
    Class.countDocuments({}),
  ]);

  const stats = [
    { label: 'Registered Colleges', value: totalColleges.toLocaleString(), color: 'var(--accent-light)', Icon: Building2 },
    { label: 'Total Students', value: totalStudents.toLocaleString(), color: 'var(--emerald)', Icon: Users },
    { label: 'Total Faculty', value: totalTeachers.toLocaleString(), color: 'var(--cyan)', Icon: Presentation },
    { label: 'Active Classes', value: totalClasses.toLocaleString(), color: 'var(--amber)', Icon: School },
  ];

  return (
    <div className="layout-with-sidebar">
      <Sidebar role="superadmin" userName={session.user.name || 'Superadmin'} />
      <div className="main-content animate-fade-in">
        <div className="page-header">
          <h1>
            Platform <span className="serif-accent">Governance</span>
          </h1>
          <p>Global oversight across all registered academic institutions</p>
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

        <div className="card">
          <h3 style={{ marginBottom: '1.15rem' }}>Quick Actions</h3>
          <div className="grid-2">
            <Link
              href="/superadmin/colleges"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.9rem',
                padding: '1rem',
                background: 'var(--glass)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--glass-border)',
                color: 'var(--text-primary)',
              }}
            >
              <div className="stat-icon-box">
                <Building2 size={18} style={{ color: 'var(--accent-light)' }} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>Manage Institutions</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Review college profiles, activate or suspend institutional accounts.
                </div>
              </div>
              <ChevronRight size={18} style={{ color: 'var(--text-muted)' }} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
