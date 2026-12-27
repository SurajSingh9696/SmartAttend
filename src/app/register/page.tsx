'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import toast from 'react-hot-toast';
import ThemeToggle from '@/components/shared/ThemeToggle';
import { ArrowLeft, ArrowRight, Building2, Check, Eye, EyeOff, X } from 'lucide-react';

const DEGREE_OPTIONS = [
  'B.Tech', 'B.E', 'B.Sc', 'B.Com', 'BBA', 'BA', 'BCA',
  'MBA', 'M.Tech', 'M.Sc', 'MCA', 'Diploma', 'PhD',
];

const BRANCH_OPTIONS: Record<string, string[]> = {
  'B.Tech': ['CSE', 'ECE', 'EEE', 'ME', 'CE', 'AI & DS', 'IT'],
  'B.E': ['CSE', 'ECE', 'EEE', 'ME', 'CE', 'IT'],
  'M.Tech': ['CSE', 'ECE', 'EEE', 'ME', 'CE', 'AI & DS'],
  'B.Sc': ['Physics', 'Chemistry', 'Mathematics', 'Computer Science', 'Biotech'],
  'M.Sc': ['Physics', 'Chemistry', 'Mathematics', 'Computer Science', 'Biotech'],
  'BCA': ['Computer Applications'],
  'MCA': ['Computer Applications'],
  'BBA': ['Finance', 'Marketing', 'HR', 'Operations'],
  'MBA': ['Finance', 'Marketing', 'HR', 'Operations', 'Business Analytics'],
  'BA': ['Economics', 'English', 'Psychology', 'Political Science'],
  'B.Com': ['Accounting', 'Banking', 'Taxation', 'Finance'],
  Diploma: ['Engineering', 'Computer Science', 'Business'],
  PhD: ['Engineering', 'Sciences', 'Management', 'Humanities'],
};

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [collegeName, setCollegeName] = useState('');
  const [collegeCode, setCollegeCode] = useState('');
  const [collegeEmail, setCollegeEmail] = useState('');
  const [collegePhone, setCollegePhone] = useState('');
  const [collegeArea, setCollegeArea] = useState('');
  const [degrees, setDegrees] = useState<string[]>([]);
  const [degreeInput, setDegreeInput] = useState('');
  const [branchesByDegree, setBranchesByDegree] = useState<Record<string, string[]>>({});
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const addDegree = (degree: string) => {
    if (!degree) return;
    if (degrees.includes(degree)) {
      toast('Degree already added');
      return;
    }
    setDegrees((prev) => [...prev, degree]);
    setBranchesByDegree((prev) => ({
      ...prev,
      [degree]: prev[degree] || [],
    }));
  };

  const removeDegree = (degree: string) => {
    setDegrees((prev) => prev.filter((d) => d !== degree));
    setBranchesByDegree((prev) => {
      const next = { ...prev };
      delete next[degree];
      return next;
    });
  };

  const toggleBranch = (degree: string, branch: string) => {
    setBranchesByDegree((prev) => {
      const current = prev[degree] || [];
      const exists = current.includes(branch);
      const nextBranches = exists ? current.filter((b) => b !== branch) : [...current, branch];
      return { ...prev, [degree]: nextBranches };
    });
  };

  const validateStep1 = () => {
    if (!collegeName.trim() || !collegeCode.trim() || !collegeEmail.trim() || !collegePhone.trim() || !collegeArea.trim()) {
      toast.error('Please complete all institution details.');
      return false;
    }
    if (degrees.length === 0) {
      toast.error('Please select at least one degree program.');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    const missing = degrees.find((deg) => (branchesByDegree[deg] || []).length === 0);
    if (missing) {
      toast.error(`Please select at least one branch for ${missing}.`);
      return false;
    }
    return true;
  };

  const validateStep3 = () => {
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return false;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match.');
      return false;
    }
    return true;
  };

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (step === 1) {
      if (validateStep1()) setStep(2);
      return;
    }
    if (step === 2) {
      if (validateStep2()) setStep(3);
      return;
    }
    if (!validateStep3()) return;

    setLoading(true);
    try {
      const collegePrograms = degrees.map((degree) => ({
        degree,
        branches: branchesByDegree[degree] || [],
      }));

      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: collegeName,
          email: collegeEmail,
          password,
          collegeCode,
          collegePhone,
          collegeArea,
          collegePrograms,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Registration failed');
        setLoading(false);
        return;
      }

      toast.success('Institution registered successfully. Please sign in.');
      router.push('/login');
    } catch {
      toast.error('Network error. Please try again later.');
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div style={{ position: 'fixed', top: '1rem', left: '1rem', zIndex: 200 }}>
        <Link href="/" className="btn btn-secondary btn-sm">
          <ArrowLeft size={14} /> Back to Home
        </Link>
      </div>
      <div style={{ position: 'fixed', top: '1rem', right: '1rem', zIndex: 200 }}>
        <ThemeToggle />
      </div>

      <div className="auth-card auth-card-wide">
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <Link
            href="/"
            style={{
              width: 52,
              height: 52,
              borderRadius: '14px',
              overflow: 'hidden',
              border: '1px solid var(--glass-border)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1rem',
            }}
          >
            <Image src="/logo.jpg" alt="SmartAttend Logo" width={52} height={52} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </Link>
          <h1 style={{ fontSize: '1.55rem', fontWeight: 700 }}>
            Register <span className="serif-accent">Institution</span>
          </h1>
          <p style={{ fontSize: '0.86rem', marginTop: '0.25rem', color: 'var(--text-muted)' }}>
            Configure your college profile and administrative credentials
          </p>
        </div>

        <form onSubmit={handleRegister} className="register-form">
          <div className="register-step-row">
            <span className="badge badge-accent">
              <Building2 size={12} /> Step {step} of 3
            </span>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {step === 1 ? 'Institution details' : step === 2 ? 'Programs & branches' : 'Administrator security'}
            </span>
          </div>

          {step === 1 && (
            <div className="register-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="register-college-name">College Name</label>
                <input
                  id="register-college-name"
                  className="input"
                  type="text"
                  placeholder="e.g. National Institute of Technology"
                  value={collegeName}
                  onChange={e => setCollegeName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="register-college-code">College Code</label>
                <input
                  id="register-college-code"
                  className="input mono"
                  type="text"
                  placeholder="e.g. NIT-001"
                  value={collegeCode}
                  onChange={e => setCollegeCode(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="register-college-email">Official Email</label>
                <input
                  id="register-college-email"
                  className="input"
                  type="email"
                  placeholder="admin@university.edu"
                  value={collegeEmail}
                  onChange={e => setCollegeEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="register-college-phone">Contact Phone</label>
                <input
                  id="register-college-phone"
                  className="input"
                  type="tel"
                  placeholder="e.g. +91 98765 43210"
                  value={collegePhone}
                  onChange={e => setCollegePhone(e.target.value)}
                  required
                />
              </div>

              <div className="form-group span-2">
                <label className="form-label" htmlFor="register-college-area">Campus Location / Area</label>
                <input
                  id="register-college-area"
                  className="input"
                  type="text"
                  placeholder="e.g. North Academic Campus, Sector 14"
                  value={collegeArea}
                  onChange={e => setCollegeArea(e.target.value)}
                  required
                />
              </div>

              <div className="form-group span-2">
                <label className="form-label" htmlFor="register-degrees">Degree Programs Offered</label>
                <select
                  id="register-degrees"
                  className="select"
                  value={degreeInput}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (!value) return;
                    addDegree(value);
                    setDegreeInput('');
                  }}
                >
                  <option value="">Select a degree program to add</option>
                  {DEGREE_OPTIONS.map((degree) => (
                    <option key={degree} value={degree}>{degree}</option>
                  ))}
                </select>
                {degrees.length > 0 && (
                  <div className="degree-chips">
                    {degrees.map((degree) => (
                      <span key={degree} className="badge badge-info degree-chip">
                        {degree}
                        <button
                          type="button"
                          onClick={() => removeDegree(degree)}
                          aria-label={`Remove ${degree}`}
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {degrees.map((degree) => (
                <div key={degree} className="form-group">
                  <label className="form-label">Branches for {degree}</label>
                  <div className="branch-grid">
                    {(BRANCH_OPTIONS[degree] || ['General']).map((branch) => {
                      const checked = (branchesByDegree[degree] || []).includes(branch);
                      return (
                        <label key={branch} className="branch-item">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleBranch(degree, branch)}
                          />
                          <span>{branch}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {step === 3 && (
            <div className="register-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="register-password">Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="register-password"
                    className="input"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    style={{ paddingRight: '2.5rem' }}
                    minLength={6}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(p => !p)}
                    style={{
                      position: 'absolute',
                      right: '0.75rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      padding: 0,
                    }}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="register-confirm-password">Confirm Password</label>
                <input
                  id="register-confirm-password"
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </div>
            </div>
          )}

          <div className="register-actions">
            <button
              type="button"
              className="btn btn-ghost btn-lg"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1}
              style={{ flex: 1 }}
            >
              <ArrowLeft size={16} /> Back
            </button>
            <button
              id="register-submit-btn"
              className="btn btn-primary btn-lg"
              type="submit"
              disabled={loading}
              style={{ flex: 2 }}
            >
              {loading ? (
                <>
                  <span className="spinner" /> Registering...
                </>
              ) : step < 3 ? (
                <>
                  Continue <ArrowRight size={16} />
                </>
              ) : (
                <>
                  <Check size={16} /> Complete Registration
                </>
              )}
            </button>
          </div>
        </form>

        <div className="divider" />

        <p style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Already registered?{' '}
          <Link href="/login" style={{ color: 'var(--accent-light)', fontWeight: 600 }}>
            Sign in to portal
          </Link>
        </p>
      </div>
    </div>
  );
}
