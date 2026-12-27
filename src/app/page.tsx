import Link from 'next/link';
import Image from 'next/image';
import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';
import ThemeToggle from '@/components/shared/ThemeToggle';
import {
  ShieldCheck,
  RefreshCw,
  MapPin,
  Zap,
  Target,
  Laptop,
  Clock,
  Globe,
  QrCode,
  Eye,
  Brain,
  GraduationCap,
  Presentation,
  Building2,
  Calendar,
  BadgeCheck,
  BarChart3,
  Radio,
  Activity,
  AlertTriangle,
  LineChart,
  Bot,
  Upload,
  CalendarDays,
  ShieldAlert,
  Settings2,
  Code2,
  Database,
  KeyRound,
  Lock,
  Timer,
  ArrowRight,
  LogIn,
  PlayCircle,
} from 'lucide-react';

export default async function LandingPage() {
  let session = null;
  try {
    session = await auth();
  } catch (err) {
    console.warn('[page] Auth session error', err);
  }

  if (session) {
    const r = session.user.role;
    if (r === 'superadmin') redirect('/superadmin/dashboard');
    if (r === 'admin') redirect('/admin/dashboard');
    if (r === 'teacher') redirect('/teacher/dashboard');
    redirect('/student/dashboard');
  }

  return (
    <main className="landing-root">
      <div className="landing-grid" />

      {/* ── Navigation ───────────────────────── */}
      <nav className="landing-nav">
        <div className="landing-nav-inner">
          <div className="nav-brand">
            <div className="logo-icon">
              <Image src="/logo.jpg" alt="SmartAttend" width={36} height={36} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <span className="logo-text">SmartAttend</span>
          </div>
          <div className="nav-links-center">
            <a href="#features" className="nav-link">Pipeline</a>
            <a href="#portals" className="nav-link">Portals</a>
            <a href="#workflow" className="nav-link">Workflow</a>
            <a href="#tech" className="nav-link">Architecture</a>
          </div>
          <div className="nav-actions">
            <Link href="/login" className="btn btn-ghost btn-sm">Sign In</Link>
            <Link href="/register" className="btn btn-primary btn-sm">
              Register <ArrowRight size={14} />
            </Link>
            <ThemeToggle size="sm" />
          </div>
        </div>
      </nav>

      {/* ── Hero ─────────────────────────────── */}
      <section className="hero-section">
        <div className="hero-badge">
          <span className="live-dot" />
          Automated &middot; Verifiable &middot; Institutional Grade
        </div>

        <h1 className="hero-title">
          Precision Attendance for{' '}
          <span className="serif-accent" style={{ color: 'var(--accent-light)' }}>
            Modern Institutions
          </span>
        </h1>

        <p className="hero-desc">
          A seven-layer verification pipeline combining device binding, campus geo-fencing,
          rotating HMAC QR credentials, and automated anomaly scoring without manual overhead.
        </p>

        <div className="hero-cta-group">
          <Link href="/login" className="btn btn-primary btn-lg">
            <LogIn size={17} />
            Launch Portal
          </Link>
          <a href="#features" className="btn btn-ghost btn-lg">
            <PlayCircle size={17} />
            Explore Pipeline
          </a>
        </div>

        {/* Metrics Strip */}
        <div className="hero-stats-strip">
          {[
            { value: '7', label: 'Security Layers', Icon: ShieldCheck },
            { value: '15s', label: 'QR Refresh', Icon: RefreshCw },
            { value: '100m', label: 'Geo Radius', Icon: MapPin },
            { value: '0%', label: 'Manual Roll Call', Icon: Zap },
            { value: '99.9%', label: 'Audit Accuracy', Icon: Target },
          ].map((s) => (
            <div key={s.label} className="hero-stat">
              <div className="hero-stat-icon"><s.Icon size={17} /></div>
              <div className="hero-stat-value">{s.value}</div>
              <div className="hero-stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Trusted By ───────────────────────── */}
      <section className="trusted-section">
        <div className="container">
          <p className="trusted-label">Designed for academic governance</p>
          <div className="trusted-logos">
            {['University Systems', 'Engineering Faculties', 'Medical Colleges', 'Technical Institutes', 'Business Schools'].map((name) => (
              <div key={name} className="trusted-logo-chip">{name}</div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Security Pipeline ────────────────── */}
      <section id="features" className="section">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">Verification Engine</span>
            <h2>
              Seven-Layer{' '}
              <span className="serif-accent">Verification</span> Pipeline
            </h2>
            <p>Every check-in passes through seven sequential integrity checks before confirmation.</p>
          </div>

          <div className="pipeline-grid-v2">
            {[
              {
                n: '01', title: 'Device Binding', Icon: Laptop,
                desc: 'Unique device identifier and browser fingerprint bound on first verified session.',
              },
              {
                n: '02', title: 'Time Window', Icon: Clock,
                desc: 'Automated scheduler opens check-in windows before lecture start and closes them on time.',
              },
              {
                n: '03', title: 'GPS Geo-fence', Icon: MapPin,
                desc: 'Haversine distance verification confirms presence within the configured campus radius.',
              },
              {
                n: '04', title: 'Network Check', Icon: Globe,
                desc: 'Validates campus IP ranges and flags anomalous VPN or proxy endpoints.',
              },
              {
                n: '05', title: 'Dynamic QR', Icon: QrCode,
                desc: 'HMAC-SHA256 signed QR payload rotates automatically to prevent token replay.',
              },
              {
                n: '06', title: 'Liveness Check', Icon: Eye,
                desc: 'Biometric presence verification step configurable at the institution level.',
              },
              {
                n: '07', title: 'Fraud Scoring', Icon: Brain,
                desc: 'Server-side risk engine evaluates device sharing, velocity, and location anomalies.',
              },
            ].map((s) => (
              <div key={s.n} className="pipeline-card-v2">
                <div className="pipeline-card-header">
                  <span className="pipeline-num-v2">{s.n}</span>
                  <span className="pipeline-icon-v2"><s.Icon size={17} /></span>
                </div>
                <h4 className="pipeline-title-v2">{s.title}</h4>
                <p className="pipeline-desc-v2">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Portals ──────────────────────────── */}
      <section id="portals" className="section section-alt">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">Role Portals</span>
            <h2>
              Purpose-Built for{' '}
              <span className="serif-accent">Every Role</span>
            </h2>
            <p>Dedicated interfaces for students, faculty members, and institution administrators.</p>
          </div>

          <div className="portals-grid-v2">
            {[
              {
                role: 'Student',
                Icon: GraduationCap,
                tagline: 'Guided check-in & trust ledger.',
                features: [
                  { Icon: Calendar, text: 'Daily class schedule overview' },
                  { Icon: ShieldCheck, text: '7-step verification pipeline' },
                  { Icon: QrCode, text: 'Live rotating QR validation' },
                  { Icon: BadgeCheck, text: 'Personal trust score tracking' },
                  { Icon: BarChart3, text: 'Filterable attendance history' },
                ],
              },
              {
                role: 'Faculty',
                Icon: Presentation,
                tagline: 'Live oversight & instant overrides.',
                features: [
                  { Icon: Radio, text: 'Real-time class monitoring' },
                  { Icon: Activity, text: 'Live student check-in feed' },
                  { Icon: QrCode, text: 'Classroom QR projector view' },
                  { Icon: AlertTriangle, text: 'Flag review & manual override' },
                  { Icon: LineChart, text: 'Exportable subject reports' },
                ],
              },
              {
                role: 'Institution',
                Icon: Building2,
                tagline: 'Complete operational control.',
                features: [
                  { Icon: Upload, text: 'Bulk CSV student & faculty import' },
                  { Icon: CalendarDays, text: 'Visual timetable scheduler' },
                  { Icon: ShieldAlert, text: 'Centralized fraud review queue' },
                  { Icon: BarChart3, text: 'Campus-wide analytics & charts' },
                  { Icon: Settings2, text: 'Configurable security policies' },
                ],
              },
            ].map((p) => (
              <div key={p.role} className="portal-card-v2">
                <div className="portal-card-top">
                  <div className="portal-emoji">
                    <p.Icon size={21} />
                  </div>
                  <div>
                    <h3 className="portal-role">{p.role} Portal</h3>
                    <p className="portal-tagline">{p.tagline}</p>
                  </div>
                </div>
                <ul className="portal-features-v2">
                  {p.features.map((f) => (
                    <li key={f.text}>
                      <span className="portal-feat-icon"><f.Icon size={15} /></span>
                      <span>{f.text}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/login" className="btn btn-secondary" style={{ width: '100%' }}>
                  Access {p.role} Portal <ArrowRight size={14} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Workflow ─────────────────────────── */}
      <section id="workflow" className="section">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">Automation</span>
            <h2>
              From Schedule to{' '}
              <span className="serif-accent">Verified Record</span>
            </h2>
            <p>End-to-end attendance orchestration driven directly by the academic timetable.</p>
          </div>

          <div className="workflow-timeline">
            {[
              {
                step: '1',
                Icon: Settings2,
                title: 'Configure Institution',
                desc: 'Administrators import rosters via CSV, define classes, and set the weekly timetable.',
              },
              {
                step: '2',
                Icon: Clock,
                title: 'Windows Auto-Open',
                desc: 'The scheduler activates attendance windows ahead of each lecture automatically.',
              },
              {
                step: '3',
                Icon: Eye,
                title: 'Students Verify',
                desc: 'Students complete the seven-layer verification flow on their registered device.',
              },
              {
                step: '4',
                Icon: Bot,
                title: 'Risk Audit Runs',
                desc: 'Clean check-ins are confirmed immediately; anomalies route to faculty and admin queues.',
              },
            ].map((item) => (
              <div key={item.step} className="workflow-card">
                <div className="workflow-step-bubble">
                  <item.Icon size={18} />
                  <span className="workflow-step-num">{item.step}</span>
                </div>
                <div className="workflow-content">
                  <h4>{item.title}</h4>
                  <p>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Technology ───────────────────────── */}
      <section id="tech" className="section section-alt">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">Architecture</span>
            <h2>
              Enterprise-Grade{' '}
              <span className="serif-accent">Foundation</span>
            </h2>
            <p>Built on a modern, type-safe stack engineered for reliability and auditability.</p>
          </div>

          <div className="tech-grid">
            {[
              { name: 'Next.js 16', category: 'Framework', desc: 'App Router, Server Components, and instrumentation hooks', Icon: Code2 },
              { name: 'MongoDB & Mongoose', category: 'Database', desc: 'Indexed schemas and real-time aggregation queries', Icon: Database },
              { name: 'NextAuth.js v5', category: 'Authentication', desc: 'Role-scoped JWT sessions with strict cookie hardening', Icon: KeyRound },
              { name: 'FingerprintJS', category: 'Device Trust', desc: 'Consistent client device identification across sessions', Icon: Laptop },
              { name: 'HMAC-SHA256', category: 'Cryptography', desc: 'Time-bound rotating QR payload signing and verification', Icon: Lock },
              { name: 'Node-Cron', category: 'Scheduler', desc: 'Continuous timetable window lifecycle synchronization', Icon: Timer },
            ].map((t) => (
              <div key={t.name} className="tech-card">
                <div className="tech-icon"><t.Icon size={20} /></div>
                <div className="tech-category">{t.category}</div>
                <h4 className="tech-name">{t.name}</h4>
                <p className="tech-desc">{t.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ───────────────────────── */}
      <section className="section">
        <div className="container">
          <div className="cta-banner">
            <span className="section-tag" style={{ marginBottom: '1rem' }}>Get Started</span>
            <h2 className="cta-banner-title">
              Modernize Academic{' '}
              <span className="serif-accent">Attendance Governance</span>
            </h2>
            <p className="cta-banner-desc">
              Register your institution or sign in to access your role-specific SmartAttend portal.
            </p>
            <div className="cta-banner-actions">
              <Link href="/login" className="btn btn-primary btn-lg">
                Sign In to Portal <ArrowRight size={16} />
              </Link>
              <Link href="/register" className="btn btn-ghost btn-lg">
                Register Institution
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────── */}
      <footer className="landing-footer-v2">
        <div className="container">
          <div className="footer-top">
            <div className="footer-brand">
              <div className="nav-brand" style={{ marginBottom: '0.65rem' }}>
                <div className="logo-icon logo-icon-sm">
                  <Image src="/logo.jpg" alt="SmartAttend" width={30} height={30} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <span className="logo-text">SmartAttend</span>
              </div>
              <p className="footer-tagline">Automated &middot; Fraud-Resistant &middot; Institutional Grade</p>
            </div>

            <div className="footer-links-col">
              <div className="footer-col-title">Platform</div>
              <a href="#features">7-Layer Pipeline</a>
              <a href="#portals">Role Portals</a>
              <a href="#workflow">Automation Workflow</a>
              <a href="#tech">Architecture</a>
            </div>

            <div className="footer-links-col">
              <div className="footer-col-title">Access</div>
              <Link href="/login">Sign In</Link>
              <Link href="/register">Register Institution</Link>
            </div>
          </div>

          <div className="footer-divider" />

          <div className="footer-bottom">
            <p>&copy; {new Date().getFullYear()} SmartAttend. Institutional Attendance Verification Platform.</p>
            <div className="footer-bottom-badges">
              <span className="footer-badge"><ShieldCheck size={13} /> Verified</span>
              <span className="footer-badge"><Zap size={13} /> Automated</span>
              <span className="footer-badge"><Target size={13} /> Auditable</span>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
