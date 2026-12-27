'use client';
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import toast from 'react-hot-toast';
import ThemeToggle from '@/components/shared/ThemeToggle';
import {
  LayoutDashboard,
  FileSpreadsheet,
  BarChart3,
  Users,
  GraduationCap,
  CalendarClock,
  ShieldAlert,
  Settings,
  Building2,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

interface NavItem {
  href: string;
  label: string;
  section?: string;
  icon: React.ReactNode;
}

const studentNav: NavItem[] = [
  { href: '/student/dashboard', label: 'Dashboard', section: 'Portal', icon: <LayoutDashboard size={17} /> },
  { href: '/student/history', label: 'My Attendance', icon: <FileSpreadsheet size={17} /> },
];

const teacherNav: NavItem[] = [
  { href: '/teacher/dashboard', label: 'Dashboard', section: 'Faculty', icon: <LayoutDashboard size={17} /> },
  { href: '/teacher/reports', label: 'Reports', icon: <BarChart3 size={17} /> },
];

const adminNav: NavItem[] = [
  { href: '/admin/dashboard', label: 'Dashboard', section: 'Overview', icon: <LayoutDashboard size={17} /> },
  { href: '/admin/users', label: 'Users', section: 'Management', icon: <Users size={17} /> },
  { href: '/admin/classes', label: 'Classes', icon: <GraduationCap size={17} /> },
  { href: '/admin/timetable', label: 'Timetable', icon: <CalendarClock size={17} /> },
  { href: '/admin/analytics', label: 'Analytics', section: 'Insights', icon: <BarChart3 size={17} /> },
  { href: '/admin/fraud', label: 'Fraud Dashboard', icon: <ShieldAlert size={17} /> },
  { href: '/admin/settings', label: 'Settings', icon: <Settings size={17} /> },
];

const superadminNav: NavItem[] = [
  { href: '/superadmin/dashboard', label: 'Dashboard', section: 'Global Overview', icon: <LayoutDashboard size={17} /> },
  { href: '/superadmin/colleges', label: 'Colleges', section: 'Institutions', icon: <Building2 size={17} /> },
];

interface SidebarProps {
  role: string;
  userName: string;
}

export default function Sidebar({ role, userName }: SidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems =
    role === 'superadmin'
      ? superadminNav
      : role === 'admin'
      ? adminNav
      : role === 'teacher'
      ? teacherNav
      : studentNav;

  const roleBadge =
    role === 'superadmin'
      ? 'badge-danger'
      : role === 'admin'
      ? 'badge-accent'
      : role === 'teacher'
      ? 'badge-info'
      : 'badge-success';

  const roleLabel =
    role === 'superadmin'
      ? 'Superadmin'
      : role === 'admin'
      ? 'Institution'
      : role === 'teacher'
      ? 'Faculty'
      : 'Student';

  const handleSignOut = async () => {
    toast.success('Signed out');
    await signOut({ redirect: false });
    window.location.replace('/');
  };

  return (
    <>
      <header className="mobile-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <button
            type="button"
            aria-label="Open navigation menu"
            onClick={() => setMobileOpen(true)}
            style={{
              width: 36,
              height: 36,
              borderRadius: '8px',
              border: '1px solid var(--glass-border)',
              background: 'var(--glass)',
              color: 'var(--text-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <Menu size={18} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <div className="logo-icon logo-icon-sm">
              <Image src="/logo.jpg" alt="SmartAttend" width={30} height={30} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <span className="logo-text" style={{ fontSize: '0.95rem' }}>SmartAttend</span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span className={`badge ${roleBadge}`}>{roleLabel}</span>
          <ThemeToggle size="sm" />
        </div>
      </header>

      <div
        className={`sidebar-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
            <div className="logo-icon">
              <Image src="/logo.jpg" alt="SmartAttend" width={36} height={36} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <div>
              <div className="font-display" style={{ fontWeight: 700, fontSize: '0.98rem', letterSpacing: '-0.02em' }}>
                SmartAttend
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Attendance Platform</div>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: '0.75rem 1.25rem 1rem', borderBottom: '1px solid var(--glass-border)', marginBottom: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
            <div
              className="font-display"
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: 'var(--accent-glow)',
                border: '1px solid rgba(59, 130, 246, 0.35)',
                color: 'var(--accent-light)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.9rem',
                flexShrink: 0,
              }}
            >
              {userName?.[0]?.toUpperCase() || '?'}
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontWeight: 600,
                  fontSize: '0.86rem',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  color: 'var(--text-primary)',
                }}
              >
                {userName}
              </div>
              <span className={`badge ${roleBadge}`} style={{ marginTop: 3 }}>
                {roleLabel}
              </span>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <div key={item.href}>
                {item.section && <div className="nav-section">{item.section}</div>}
                <Link
                  href={item.href}
                  className={`nav-item ${active ? 'active' : ''}`}
                  onClick={() => setMobileOpen(false)}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              </div>
            );
          })}
        </nav>

        <div
          style={{
            padding: '0.9rem 0.75rem 0',
            borderTop: '1px solid var(--glass-border)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <button
            id="sidebar-signout-btn"
            type="button"
            className="nav-item"
            style={{
              flex: 1,
              border: '1px solid transparent',
              background: 'none',
              cursor: 'pointer',
              color: 'var(--rose)',
              marginBottom: 0,
            }}
            onClick={handleSignOut}
          >
            <LogOut size={17} />
            <span>Sign Out</span>
          </button>
          <ThemeToggle size="sm" />
        </div>
      </aside>
    </>
  );
}
