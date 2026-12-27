'use client';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { School, Plus, Pencil, Trash2, Users, Presentation, CalendarClock, X } from 'lucide-react';

interface ClassData {
  _id: string;
  name: string;
  department: string;
  semester: number;
  students: string[];
  teachers: string[];
  totalStudents: number;
}

export default function ClassesManager() {
  const [classes, setClasses] = useState<ClassData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassData | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClassData | null>(null);
  const [formData, setFormData] = useState({ name: '', department: '', semester: 1 });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchClasses();
  }, []);

  async function fetchClasses() {
    setLoading(true);
    try {
      const res = await fetch('/api/classes');
      const data = await res.json();
      setClasses(data.classes || []);
    } catch {
      toast.error('Failed to fetch classes');
    } finally {
      setLoading(false);
    }
  }

  function openCreate() {
    setEditingClass(null);
    setFormData({ name: '', department: '', semester: 1 });
    setShowModal(true);
  }

  function openEdit(cls: ClassData) {
    setEditingClass(cls);
    setFormData({ name: cls.name, department: cls.department, semester: cls.semester });
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const url = editingClass ? `/api/classes/${editingClass._id}` : '/api/classes';
      const method = editingClass ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        toast.success(editingClass ? 'Class updated' : 'Class created successfully');
        setShowModal(false);
        fetchClasses();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Operation failed');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/classes/${deleteTarget._id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Class and associated timetable slots deleted');
        setDeleteTarget(null);
        fetchClasses();
      } else {
        toast.error('Failed to delete class');
      }
    } catch {
      toast.error('Error deleting class');
    }
  }

  return (
    <div className="main-content animate-fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <School size={24} style={{ color: 'var(--accent-light)' }} />
            <span>Class <span className="serif-accent">Management</span></span>
          </h1>
          <p>Organize academic sections, cohorts, and timetable assignments</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> Create Class
        </button>
      </div>

      {loading ? (
        <div className="card" style={{ padding: '3rem', textAlign: 'center' }}>
          <span className="spinner" />
          <p style={{ marginTop: '0.75rem' }}>Loading classes...</p>
        </div>
      ) : classes.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <School size={36} style={{ color: 'var(--text-muted)', margin: '0 auto 0.75rem' }} />
          <h3>No classes configured</h3>
          <p style={{ marginTop: '0.25rem' }}>Create your first class section to start scheduling lectures.</p>
          <button type="button" className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={openCreate}>
            <Plus size={16} /> Create Class
          </button>
        </div>
      ) : (
        <div className="grid-2">
          {classes.map((cls) => (
            <div key={cls._id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.12rem' }}>{cls.name}</h3>
                  <p style={{ margin: '0.15rem 0 0', fontSize: '0.84rem' }}>
                    {cls.department} &middot; Semester {cls.semester}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button type="button" className="btn btn-sm btn-secondary" title="Edit class" onClick={() => openEdit(cls)}>
                    <Pencil size={13} />
                  </button>
                  <button type="button" className="btn btn-sm btn-danger" title="Delete class" onClick={() => setDeleteTarget(cls)}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              <div className="grid-2" style={{ gap: '0.75rem', marginBottom: '1rem' }}>
                <div style={{ padding: '0.75rem', background: 'var(--glass)', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <Users size={18} style={{ color: 'var(--accent-light)' }} />
                  <div>
                    <div className="font-display" style={{ fontWeight: 700, fontSize: '1.2rem' }}>{cls.totalStudents || cls.students?.length || 0}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Students</div>
                  </div>
                </div>
                <div style={{ padding: '0.75rem', background: 'var(--glass)', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <Presentation size={18} style={{ color: 'var(--cyan)' }} />
                  <div>
                    <div className="font-display" style={{ fontWeight: 700, fontSize: '1.2rem' }}>{cls.teachers?.length || 0}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Faculty</div>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Link href="/admin/timetable" className="btn btn-secondary btn-sm" style={{ flex: 1 }}>
                  <CalendarClock size={14} /> Manage Timetable
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0 }}>{editingClass ? 'Edit Class' : 'Create New Class'}</h3>
              <button type="button" onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Class Name</label>
                <input className="input" required placeholder="e.g. CSE-A" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input className="input" required placeholder="e.g. Computer Science" value={formData.department} onChange={(e) => setFormData({ ...formData, department: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Semester</label>
                <input className="input mono" type="number" min="1" max="10" required value={formData.semester} onChange={(e) => setFormData({ ...formData, semester: Number(e.target.value) })} />
              </div>
              <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <><span className="spinner" /> Saving...</> : editingClass ? 'Update Class' : 'Create Class'}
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
            <h3 style={{ marginBottom: '0.5rem' }}>Delete Class</h3>
            <p style={{ fontSize: '0.86rem', marginBottom: '1.25rem' }}>
              Delete <strong>{deleteTarget.name}</strong>? This will also remove all timetable slots scheduled for this class.
            </p>
            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={confirmDelete}>
                <Trash2 size={14} /> Delete Class
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
