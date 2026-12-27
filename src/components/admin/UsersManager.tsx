'use client';
import { useState, useRef, useEffect } from 'react';
import toast from 'react-hot-toast';
import Papa from 'papaparse';
import {
  FileText,
  Upload,
  Users2,
  GraduationCap,
  Presentation,
  UserPlus,
  Download,
  Search,
  Trash2,
  Power,
  X,
} from 'lucide-react';

type TabType = 'students' | 'teachers';

interface UserData {
  _id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  rollNo?: string;
  department?: string;
  semester?: number;
  className?: string;
  employeeId?: string;
  trustScore?: number;
}

interface ClassOption {
  _id: string;
  name: string;
  department: string;
  semester: number;
}

export default function UsersManager() {
  const [tab, setTab] = useState<TabType>('students');
  const [uploading, setUploading] = useState(false);
  const [users, setUsers] = useState<UserData[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<UserData | null>(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    rollNo: '',
    classId: '',
    department: '',
    semester: 1,
    employeeId: '',
    subjects: '',
  });

  useEffect(() => {
    let ignore = false;
    Promise.all([fetch('/api/admin/users'), fetch('/api/classes')])
      .then(async ([usersRes, clsRes]) => {
        const usersData = await usersRes.json();
        const clsData = await clsRes.json();
        if (ignore) return;
        setUsers(usersData.users || []);
        const clsList: ClassOption[] = clsData.classes || [];
        setClasses(clsList);
        if (clsList.length > 0) {
          setForm((prev) => ({
            ...prev,
            classId: prev.classId || clsList[0]._id,
            department: prev.department || clsList[0].department || '',
            semester: prev.semester || clsList[0].semester || 1,
          }));
        }
      })
      .catch(() => {
        if (!ignore) toast.error('Failed to fetch user directory');
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [usersRes, clsRes] = await Promise.all([
        fetch('/api/admin/users'),
        fetch('/api/classes'),
      ]);
      const usersData = await usersRes.json();
      const clsData = await clsRes.json();
      setUsers(usersData.users || []);
      const clsList = clsData.classes || [];
      setClasses(clsList);
      if (clsList.length > 0 && !form.classId) {
        setForm(prev => ({
          ...prev,
          classId: clsList[0]._id,
          department: clsList[0].department || '',
          semester: clsList[0].semester || 1,
        }));
      }
    } catch {
      toast.error('Failed to fetch user directory');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const role = tab === 'students' ? 'student' : 'teacher';
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to create user');
        return;
      }
      toast.success(`${role === 'student' ? 'Student' : 'Teacher'} added successfully`);
      setShowAddModal(false);
      setForm(prev => ({
        ...prev,
        name: '',
        email: '',
        password: '',
        rollNo: '',
        employeeId: '',
        subjects: '',
      }));
      fetchData();
    } catch {
      toast.error('Network error creating user');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(user: UserData) {
    try {
      const res = await fetch(`/api/admin/users/${user._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      if (res.ok) {
        toast.success(`${user.name} ${user.isActive ? 'deactivated' : 'activated'}`);
        fetchData();
      } else {
        toast.error('Failed to update user status');
      }
    } catch {
      toast.error('Network error');
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/admin/users/${deleteTarget._id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('User removed');
        setDeleteTarget(null);
        fetchData();
      } else {
        toast.error('Failed to delete user');
      }
    } catch {
      toast.error('Error deleting user');
    }
  }

  function downloadTemplate() {
    const csv =
      tab === 'students'
        ? `name,rollNo,email,classId,department,semester\nAarav Mehta,CSE2401,aarav.m@demo.edu,${classes[0]?.name || 'CSE-A'},Computer Science,5`
        : `name,email,department,employeeId,subjects\nDr. Kavita Rao,kavita.r@demo.edu,Computer Science,EMP101,DBMS;OS`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tab}-template.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${tab} CSV template`);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const rows = (results.data as Array<Record<string, unknown>>).map((row) => ({
            ...row,
            role: tab === 'students' ? 'student' : 'teacher',
          }));

          const res = await fetch('/api/admin/bulk-upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rows }),
          });

          const data = await res.json();
          if (res.ok) {
            toast.success(`Imported ${data.created} accounts (${data.skipped} skipped)`);
            if (data.errors?.length > 0) {
              toast.error(`${data.errors.length} row(s) had errors`);
            }
            fetchData();
          } else {
            toast.error(data.error || 'Upload failed');
          }
        } catch {
          toast.error('Upload error');
        } finally {
          setUploading(false);
          if (fileRef.current) fileRef.current.value = '';
        }
      },
      error: () => {
        toast.error('Failed to parse CSV file');
        setUploading(false);
        if (fileRef.current) fileRef.current.value = '';
      },
    });
  }

  const filtered = users.filter(
    (u) =>
      (tab === 'students' ? u.role === 'student' : u.role === 'teacher') &&
      (u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase()) ||
        (u.rollNo || '').toLowerCase().includes(search.toLowerCase()) ||
        (u.employeeId || '').toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="main-content animate-fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <Users2 size={24} style={{ color: 'var(--accent-light)' }} />
            <span>User <span className="serif-accent">Directory</span></span>
          </h1>
          <p>Onboard students and faculty individually or in bulk via CSV</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={downloadTemplate}>
            <Download size={14} /> CSV Template
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowAddModal(true)}>
            <UserPlus size={14} /> Add {tab === 'students' ? 'Student' : 'Teacher'}
          </button>
        </div>
      </div>

      {/* Role Tabs & CSV Upload */}
      <div className="card" style={{ marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Upload size={17} style={{ color: 'var(--accent-light)' }} /> Bulk CSV Import
          </h3>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {(['students', 'teachers'] as TabType[]).map((t) => (
              <button key={t} type="button" className={`btn btn-sm ${tab === t ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab(t)}>
                {t === 'students' ? <><GraduationCap size={14} /> Students</> : <><Presentation size={14} /> Teachers</>}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            border: '1.5px dashed var(--border-strong)',
            borderRadius: 'var(--radius-lg)',
            padding: '2rem 1rem',
            textAlign: 'center',
            cursor: uploading ? 'wait' : 'pointer',
            transition: 'var(--transition)',
            marginBottom: '1rem',
            background: 'var(--glass)',
            opacity: uploading ? 0.6 : 1,
          }}
          onClick={() => !uploading && fileRef.current?.click()}
        >
          <input ref={fileRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={handleFileChange} />
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.6rem', color: 'var(--accent-light)' }}>
            <FileText size={26} />
          </div>
          <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.2rem' }}>
            {uploading ? 'Processing CSV...' : `Upload ${tab === 'students' ? 'Students' : 'Teachers'} CSV`}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Click to browse a .csv file from your device</div>
        </div>

        <div className="alert alert-info">
          <FileText size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: '0.82rem' }}>
            <strong>Columns:</strong>{' '}
            <span className="mono" style={{ fontSize: '0.76rem' }}>
              {tab === 'students'
                ? 'name, rollNo, email, classId (or className), department, semester'
                : 'name, email, department, employeeId, subjects'}
            </span>
            <br />Default password <span className="mono">demo123</span> and initial trust score <span className="mono">100</span> are assigned automatically.
          </div>
        </div>
      </div>

      {/* User Table */}
      <div className="card" style={{ padding: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', padding: '1.15rem 1.4rem', borderBottom: '1px solid var(--glass-border)' }}>
          <h3>{tab === 'students' ? 'Students' : 'Faculty'} ({filtered.length})</h3>
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 280 }}>
            <Search size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              className="input"
              placeholder="Search name, email, ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '2.25rem' }}
            />
          </div>
        </div>
        <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
          {loading ? (
            <div style={{ padding: '2.5rem', textAlign: 'center' }}><span className="spinner" /></div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>{tab === 'students' ? 'Roll No / Class' : 'Employee ID / Dept'}</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u._id}>
                    <td style={{ fontWeight: 600 }}>{u.name}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>{u.email}</td>
                    <td>
                      <div className="mono" style={{ fontSize: '0.78rem' }}>
                        {tab === 'students' ? u.rollNo || '—' : u.employeeId || '—'}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {tab === 'students' ? u.className || u.department || '—' : u.department || '—'}
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${u.isActive ? 'badge-success' : 'badge-danger'}`}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          title={u.isActive ? 'Deactivate' : 'Activate'}
                          onClick={() => handleToggleActive(u)}
                        >
                          <Power size={13} /> {u.isActive ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          title="Delete user"
                          onClick={() => setDeleteTarget(u)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                      No matching {tab} found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Add User Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0 }}>Add {tab === 'students' ? 'Student' : 'Faculty Member'}</h3>
              <button type="button" onClick={() => setShowAddModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateUser} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Ananya Verma" />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@university.edu" />
              </div>
              <div className="form-group">
                <label className="form-label">Initial Password (optional)</label>
                <input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Defaults to demo123" />
              </div>

              {tab === 'students' ? (
                <>
                  <div className="grid-2" style={{ gap: '0.75rem' }}>
                    <div className="form-group">
                      <label className="form-label">Roll Number</label>
                      <input className="input mono" required value={form.rollNo} onChange={(e) => setForm({ ...form, rollNo: e.target.value })} placeholder="CSE2401" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Class</label>
                      <select
                        className="select"
                        required
                        value={form.classId}
                        onChange={(e) => {
                          const selected = classes.find((c) => c._id === e.target.value);
                          setForm({
                            ...form,
                            classId: e.target.value,
                            department: selected?.department || form.department,
                            semester: selected?.semester || form.semester,
                          });
                        }}
                      >
                        <option value="">Select class</option>
                        {classes.map((c) => (
                          <option key={c._id} value={c._id}>{c.name} ({c.department})</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid-2" style={{ gap: '0.75rem' }}>
                    <div className="form-group">
                      <label className="form-label">Department</label>
                      <input className="input" required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="Computer Science" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Semester</label>
                      <input className="input mono" type="number" min={1} max={10} required value={form.semester} onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })} />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid-2" style={{ gap: '0.75rem' }}>
                    <div className="form-group">
                      <label className="form-label">Employee ID</label>
                      <input className="input mono" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} placeholder="EMP105" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Department</label>
                      <input className="input" required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="Computer Science" />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Subjects (comma-separated)</label>
                    <input className="input" value={form.subjects} onChange={(e) => setForm({ ...form, subjects: e.target.value })} placeholder="DBMS, Operating Systems" />
                  </div>
                </>
              )}

              <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <><span className="spinner" /> Saving...</> : 'Save Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="modal-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="modal-card" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginBottom: '0.5rem' }}>Remove User Account</h3>
            <p style={{ fontSize: '0.86rem', marginBottom: '1.25rem' }}>
              Are you sure you want to permanently remove <strong>{deleteTarget.name}</strong> ({deleteTarget.email})?
            </p>
            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={confirmDelete}>
                <Trash2 size={14} /> Remove User
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
