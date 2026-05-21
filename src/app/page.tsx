import Link from "next/link";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import ThemeToggle from "@/components/shared/ThemeToggle";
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
} from "lucide-react";


export default async function LandingPage() {
  let session = null;
  try {
    session = await auth();
  } catch (err) {
    console.warn('[page] Auth session error (likely old cookie)', err);
  }

  if (session) {
    const r = session.user.role;
    if (r === "superadmin") redirect("/superadmin/dashboard");
    if (r === "admin") redirect("/admin/dashboard");
    if (r === "teacher") redirect("/teacher/dashboard");
    redirect("/student/dashboard");
  }

  return (
    <main className="landing-root">
      {/* Background layers */}
      <div className="landing-grid" />
      <div className="orb orb-1" />
      <div className="orb orb-2" />
      <div className="orb orb-3" />
      <div className="orb orb-4" />

      {/* ── Navigation ───────────────────────── */}
      <nav className="landing-nav">
        <div className="landing-nav-inner">
          <div className="nav-brand">
            <div className="logo-icon" style={{ background: 'transparent', padding: 0 }}>
              <img src="/logo.jpg" alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
            <span className="logo-text">SmartAttend</span>
          </div>
          <div className="nav-links-center">
            <a href="#features" className="nav-link">Features</a>
            <a href="#portals" className="nav-link">Portals</a>
            <a href="#workflow" className="nav-link">Workflow</a>
            <a href="#tech" className="nav-link">Technology</a>
          </div>
          <div className="nav-actions">
            <Link href="/login" className="btn btn-ghost btn-sm">Sign In</Link>
            <Link href="/register" className="btn btn-primary btn-sm">Get Started →</Link>
            <ThemeToggle size="sm" />
          </div>
        </div>
      </nav>

      {/* ── Hero ─────────────────────────────── */}
      <section className="hero-section">
        <div className="hero-badge">
          <span className="live-dot" />
          AI-Powered &nbsp;·&nbsp; Fraud-Resistant &nbsp;·&nbsp; Fully Automated
        </div>

        <h1 className="hero-title">
          The Future of<br />
          <span className="gradient-text">Smart Attendance</span>
        </h1>

        <p className="hero-desc">
          Seven-layer biometric verification with device fingerprinting, GPS validation,
          dynamic QR codes, and real-time fraud detection — all orchestrated automatically.
        </p>

        <div className="hero-cta-group">
          <Link href="/login" className="btn btn-primary btn-lg hero-cta-primary">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
              <polyline points="10 17 15 12 10 7" />
              <line x1="15" y1="12" x2="3" y2="12" />
            </svg>
            Launch Portal
          </Link>
          <a href="#features" className="btn btn-ghost btn-lg">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <polygon points="10 8 16 12 10 16 10 8" />
            </svg>
            See How It Works
          </a>
        </div>

        {/* Stats */}
        <div className="hero-stats-strip">
          {[
            { value: "7", label: "Security Layers", Icon: ShieldCheck },
            { value: "15s", label: "QR Refresh Rate", Icon: RefreshCw },
            { value: "100m", label: "Geo-fence Radius", Icon: MapPin },
            { value: "0%", label: "Manual Effort", Icon: Zap },
            { value: "99.9%", label: "Detection Accuracy", Icon: Target },
          ].map((s) => (
            <div key={s.label} className="hero-stat">
              <div className="hero-stat-icon"><s.Icon className="icon-muted" /></div>
              <div className="hero-stat-value">{s.value}</div>
              <div className="hero-stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Trusted By ───────────────────────── */}
      <section className="trusted-section">
        <div className="container">
          <p className="trusted-label">Built for modern academic institutions</p>
          <div className="trusted-logos">
            {["University System", "Engineering College", "Medical Academy", "Tech Institute", "Business School"].map((name) => (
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
            <h2>7-Layer Security Pipeline</h2>
            <p>Every attendance request passes through all layers before being accepted. No shortcuts, no workarounds.</p>
          </div>

          <div className="pipeline-grid-v2">
            {[
              {
                n: "01", title: "Device Binding", Icon: Laptop,
                desc: "Unique device ID + browser fingerprint registered on first login. Cannot be shared or spoofed.",
                color: "var(--accent)", glow: "var(--accent-glow)"
              },
              {
                n: "02", title: "Time Window", Icon: Clock,
                desc: "Window opens 10 min before class, closes 5 min after start. Automated via cron scheduler.",
                color: "var(--cyan)", glow: "var(--cyan-glow)"
              },
              {
                n: "03", title: "GPS Verification", Icon: MapPin,
                desc: "Student GPS must be within 100m of campus coordinates. Location spoofers are detected instantly.",
                color: "var(--emerald)", glow: "var(--emerald-glow)"
              },
              {
                n: "04", title: "Network Check", Icon: Globe,
                desc: "Campus IP range verified. VPN and proxy detection active on every single attendance request.",
                color: "var(--amber)", glow: "var(--amber-glow)"
              },
              {
                n: "05", title: "Dynamic QR", Icon: QrCode,
                desc: "HMAC-signed token rotates every 15 seconds. Replay attacks are blocked at the server level.",
                color: "var(--violet)", glow: "rgba(30,58,138,0.25)"
              },
              {
                n: "06", title: "Face + Liveness", Icon: Eye,
                desc: "Biometric face match with blink and head-movement liveness detection via face-api.js.",
                color: "var(--rose)", glow: "var(--rose-glow)"
              },
              {
                n: "07", title: "Fraud Analysis", Icon: Brain,
                desc: "Risk scoring engine. GPS clusters, device sharing, and fast submissions flagged instantly.",
                color: "var(--cyan)", glow: "var(--cyan-glow)"
              },
            ].map((s, i) => (
              <div key={s.n} className="pipeline-card-v2" style={{ "--card-color": s.color, "--card-glow": s.glow, animationDelay: `${i * 0.08}s` } as React.CSSProperties}>
                <div className="pipeline-card-header">
                  <span className="pipeline-num-v2">{s.n}</span>
                  <span className="pipeline-icon-v2"><s.Icon className="icon-muted" /></span>
                </div>
                <div className="pipeline-connector" />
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
            <span className="section-tag">Three Portals</span>
            <h2>Built for Every Role</h2>
            <p>One unified platform with three purpose-built, role-specific experiences.</p>
          </div>

          <div className="portals-grid-v2">
            {[
              {
                role: "Student",
                Icon: GraduationCap,
                color: "var(--accent)",
                glow: "rgba(37,99,235,0.12)",
                border: "rgba(37,99,235,0.25)",
                tagline: "Your attendance, your trust score.",
                features: [
                  { Icon: Calendar, text: "View today's schedule" },
                  { Icon: ShieldCheck, text: "7-step verification pipeline" },
                  { Icon: QrCode, text: "Live QR code scanner" },
                  { Icon: BadgeCheck, text: "Trust score tracker" },
                  { Icon: BarChart3, text: "Full attendance history" },
                ],
              },
              {
                role: "Teacher",
                Icon: Presentation,
                color: "var(--cyan)",
                glow: "rgba(14,165,233,0.12)",
                border: "rgba(14,165,233,0.25)",
                tagline: "Monitor live, review flags.",
                features: [
                  { Icon: Radio, text: "Live class monitoring" },
                  { Icon: Activity, text: "Real-time attendance feed" },
                  { Icon: AlertTriangle, text: "Flag review & override" },
                  { Icon: LineChart, text: "Subject-wise reports" },
                  { Icon: Bot, text: "Fully automated — no manual work" },
                ],
              },
              {
                role: "College",
                Icon: Building2,
                color: "var(--violet)",
                glow: "rgba(30,58,138,0.12)",
                border: "rgba(30,58,138,0.25)",
                tagline: "Full platform control.",
                features: [
                  { Icon: Upload, text: "Bulk CSV student import" },
                  { Icon: CalendarDays, text: "Visual timetable builder" },
                  { Icon: ShieldAlert, text: "Fraud detection dashboard" },
                  { Icon: BarChart3, text: "Platform-wide analytics" },
                  { Icon: Settings2, text: "Verification engine config" },
                ],
              },
            ].map((p) => (
              <div
                key={p.role}
                className="portal-card-v2"
                style={{
                  background: p.glow,
                  borderColor: p.border,
                  "--portal-color": p.color,
                } as React.CSSProperties}
              >
                <div className="portal-card-top">
                  <div className="portal-emoji" style={{ background: p.glow, border: `1px solid ${p.border}` }}>
                    <p.Icon className="icon-muted" />
                  </div>
                  <div>
                    <h3 className="portal-role" style={{ color: p.color }}>{p.role} Portal</h3>
                    <p className="portal-tagline">{p.tagline}</p>
                  </div>
                </div>
                <ul className="portal-features-v2">
                  {p.features.map((f) => (
                    <li key={f.text}>
                      <span className="portal-feat-icon"><f.Icon className="icon-muted" /></span>
                      <span>{f.text}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/login"
                  className="btn portal-cta-btn"
                  style={{ background: p.color } as React.CSSProperties}
                >
                  Enter {p.role} Portal →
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
            <span className="section-tag">Workflow</span>
            <h2>From Zero to Verified in 60 Seconds</h2>
            <p>Fully automated pipeline — from class scheduling to attendance confirmation.</p>
          </div>

          <div className="workflow-timeline">
            {[
              {
                step: "1",
                Icon: Settings2,
                title: "Admin Sets Up",
                desc: "Admin creates classes, uploads student roster via CSV, and builds the timetable. System auto-activates attendance windows.",
                color: "var(--accent)",
              },
              {
                step: "2",
                Icon: Clock,
                title: "Window Auto-Opens",
                desc: "A scheduler detects class start time and automatically opens the attendance window — no teacher action required.",
                color: "var(--cyan)",
              },
              {
                step: "3",
                Icon: Eye,
                title: "Student Verifies",
                desc: "Student passes through all verification layers in sequence on their registered device.",
                color: "var(--violet)",
              },
              {
                step: "4",
                Icon: ShieldCheck,
                title: "Fraud Engine Runs",
                desc: "Risk scoring engine evaluates the attempt. Suspicious entries are auto-flagged. Clean entries marked present instantly.",
                color: "var(--emerald)",
              },
            ].map((item, i) => (
              <div key={item.step} className="workflow-card">
                <div className="workflow-step-bubble" style={{ background: `linear-gradient(135deg, ${item.color}, rgba(255,255,255,0.1))`, boxShadow: `0 0 24px ${item.color}55` }}>
                  <span className="workflow-step-icon"><item.Icon className="icon-muted" /></span>
                  <span className="workflow-step-num">{item.step}</span>
                </div>
                {i < 3 && <div className="workflow-connector" />}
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
            <span className="section-tag">Technology Stack</span>
            <h2>Enterprise-Grade Architecture</h2>
            <p>Built on a battle-tested, modern stack designed for scalability and security.</p>
          </div>

          <div className="tech-grid">
            {[
              { name: "Next.js 16", category: "Framework", desc: "App Router, Server Components, edge-ready", Icon: Code2 },
              { name: "MongoDB", category: "Database", desc: "Flexible document store with aggregation pipelines", Icon: Database },
              { name: "NextAuth.js", category: "Auth", desc: "Role-based JWT sessions with credential flows", Icon: KeyRound },
              { name: "face-api.js", category: "Biometrics", desc: "On-device face recognition + liveness detection", Icon: Eye },
              { name: "WebCrypto HMAC", category: "Security", desc: "Dynamic QR token signing and verification", Icon: Lock },
              { name: "Node-Cron", category: "Scheduler", desc: "Automated attendance window management", Icon: Timer },
            ].map((t) => (
              <div key={t.name} className="tech-card">
                <div className="tech-icon"><t.Icon className="icon-muted" /></div>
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
            <div className="cta-banner-orb" />
            <div className="cta-banner-content">
              <span className="section-tag" style={{ marginBottom: "1.25rem", display: "inline-block" }}>Ready to Start?</span>
              <h2 className="cta-banner-title">Eliminate Attendance Fraud Today</h2>
              <p className="cta-banner-desc">
                Deploy SmartAttend in minutes. Trusted by institutions that demand precision and zero manual overhead.
              </p>
              <div className="cta-banner-actions">
                <Link href="/login" className="btn btn-primary btn-lg">
                  Launch Portal →
                </Link>
                <a href="#features" className="btn btn-ghost btn-lg">
                  Explore Features
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────── */}
      <footer className="landing-footer-v2">
        <div className="container">
          <div className="footer-top">
            <div className="footer-brand">
              <div className="nav-brand" style={{ marginBottom: "0.75rem" }}>
                <div className="logo-icon logo-icon-sm" style={{ background: 'transparent', padding: 0 }}>
                  <img src="/logo.jpg" alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </div>
                <span className="logo-text" style={{ fontSize: "1rem" }}>SmartAttend</span>
              </div>
              <p className="footer-tagline">Automated · Fraud-Resistant · University-Grade</p>
            </div>

            <div className="footer-links-col">
              <div className="footer-col-title">Platform</div>
              <a href="#features">7-Layer Pipeline</a>
              <a href="#portals">Student Portal</a>
              <a href="#portals">Teacher Portal</a>
              <a href="#portals">College Portal</a>
            </div>

            <div className="footer-links-col">
              <div className="footer-col-title">Access</div>
              <Link href="/login">Sign In</Link>
              <a href="#workflow">How It Works</a>
              <a href="#tech">Technology</a>
            </div>
          </div>

          <div className="footer-divider" />

          <div className="footer-bottom">
            <p>© 2025 SmartAttend. Built with Next.js, MongoDB and NextAuth.</p>
            <div className="footer-bottom-badges">
              <span className="footer-badge"><ShieldCheck className="icon-muted" /> Secure</span>
              <span className="footer-badge"><Zap className="icon-muted" /> Automated</span>
              <span className="footer-badge"><Target className="icon-muted" /> Accurate</span>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}