'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import ThemeToggle from '@/components/shared/ThemeToggle';

const DEGREE_OPTIONS = [
  'B.Tech',
  'B.E',
  'B.Sc',
  'B.Com',
  'BBA',
  'BA',
  'BCA',
  'MBA',
  'M.Tech',
  'M.Sc',
  'MCA',
  'Diploma',
  'PhD',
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
      toast('Degree already added.');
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
      toast.error('Please complete all college details.');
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
      toast.error(`Please select branches for ${missing}.`);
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
      
      toast.success('College account created successfully! Please log in.');
      router.push('/login');
    } catch (error) {
      toast.error('Network error. Please try again later.');
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      {/* Floating theme toggle */}
      <div style={{ position: 'fixed', top: '1rem', right: '1rem', zIndex: 200 }}>
        <ThemeToggle />
      </div>

      <div className="auth-card auth-card-wide">
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: 56, height: 56, borderRadius: '16px',
            background: 'transparent',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 1rem',
          }}>
            <img src="/logo.jpg" alt="SmartAttend Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Register College</h1>
          <p style={{ fontSize: '0.875rem', marginTop: '0.25rem', color: 'var(--text-muted)' }}>
            Set up your institution profile and administrator access
          </p>
        </div>

        <form onSubmit={handleRegister} className="register-form">
          <div className="register-step-row">
            <span className="badge badge-info">Step {step} of 3</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {step === 1 ? 'College details' : step === 2 ? 'Programs & branches' : 'Security'}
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
                  placeholder="e.g. Example University"
                  value={collegeName}
                  onChange={e => setCollegeName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="register-college-code">College Code</label>
                <input
                  id="register-college-code"
                  className="input"
                  type="text"
                  placeholder="e.g. EXU-001"
                  value={collegeCode}
                  onChange={e => setCollegeCode(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="register-college-email">College Email</label>
                <input
                  id="register-college-email"
                  className="input"
                  type="email"
                  placeholder="contact@university.edu"
                  value={collegeEmail}
                  onChange={e => setCollegeEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="register-college-phone">College Phone</label>
                <input
                  id="register-college-phone"
                  className="input"
                  type="tel"
                  placeholder="e.g. +1 555 0123"
                  value={collegePhone}
                  onChange={e => setCollegePhone(e.target.value)}
                  required
                />
              </div>

              <div className="form-group span-2">
                <label className="form-label" htmlFor="register-college-area">College Area</label>
                <input
                  id="register-college-area"
                  className="input"
                  type="text"
                  placeholder="e.g. Downtown Campus"
                  value={collegeArea}
                  onChange={e => setCollegeArea(e.target.value)}
                  required
                />
              </div>

              <div className="form-group span-2">
                <label className="form-label" htmlFor="register-degrees">College Courses (Degrees)</label>
                <select
                  id="register-degrees"
                  className="input"
                  value={degreeInput}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (!value) return;
                    addDegree(value);
                    setDegreeInput('');
                  }}
                  required
                >
                  <option value="">Select a degree</option>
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
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  Select a degree to add it. Repeat to add more.
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <>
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
                          {branch}
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </>
          )}

          {step === 3 && (
            <>
              <div className="form-group">
                <label className="form-label" htmlFor="register-password">Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="register-password"
                    className="input"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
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
                      position: 'absolute', right: '0.75rem', top: '50%',
                      transform: 'translateY(-50%)', background: 'none',
                      border: 'none', cursor: 'pointer', color: 'var(--text-muted)',
                      display: 'flex', alignItems: 'center', padding: 0,
                    }}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="register-confirm-password">Confirm Password</label>
                <input
                  id="register-confirm-password"
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </div>
            </>
          )}

          <div className="register-actions">
            <button
              type="button"
              className="btn btn-ghost btn-lg"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1}
              style={{ flex: 1 }}
            >
              Back
            </button>
            <button
              id="register-submit-btn"
              className="btn btn-primary btn-lg"
              type="submit"
              disabled={loading}
              style={{ flex: 2, justifyContent: 'center' }}
            >
              {loading
                ? <><span className="spinner" /> Registering College...</>
                : step < 3
                  ? 'Continue →'
                  : 'Register College'
              }
            </button>
          </div>
        </form>

        <div className="divider" />

        <p style={{ textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
          Already have an account?{' '}
          <Link href="/login" style={{ color: 'var(--accent-light)', fontWeight: 600 }}>
            Sign in →
          </Link>
        </p>
      </div>
    </div>
  );
}
