'use client';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { CalendarClock, Zap, Plus, Trash2, Radio, Clock, MapPin, User, X, Pencil } from 'lucide-react';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TIMES = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

interface TeacherOption {
  teacherId: string;
  userId: string;
  name: string;
  email: string;
}

interface SlotData {
  _id: string;
  subject: string;
  teacherId: string;
  teacherName?: string;
  room: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  attendanceWindowOpen?: boolean;
}

interface ClassOption {
  _id: string;
  name: string;
}

export default function TimetableManager() {
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [mobileDay, setMobileDay] = useState<number>(() => {
    const today = new Date().getDay();
    return today === 0 ? 1 : today;
  });
  const [timetable, setTimetable] = useState<SlotData[]>([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [activeSlot, setActiveSlot] = useState<SlotData | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    subject: '',
    teacherId: '',
    room: '',
    dayOfWeek: 1,
    startTime: '09:00',
    endTime: '10:00',
  });

  useEffect(() => {
    let ignore = false;
    const params = new URLSearchParams(window.location.search);
    const requestedClassId = params.get('classId');

    Promise.all([fetch('/api/classes'), fetch('/api/admin/users')])
      .then(async ([clsRes, usersRes]) => {
        const clsData = await clsRes.json();
        const usersData = await usersRes.json();
        if (ignore) return;
        const clsList: ClassOption[] = clsData.classes || [];
        setClasses(clsList);
        setTeachers(usersData.teachers || []);

        if (requestedClassId && clsList.some((c) => c._id === requestedClassId)) {
          setSelectedClass(requestedClassId);
        } else if (clsList.length > 0) {
          setSelectedClass(clsList[0]._id);
        } else {
          setLoading(false);
        }
      })
      .catch(() => {
        if (!ignore) {
          toast.error('Failed to load classes and faculty');
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  const fetchTimetable = async (classId: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/timetable?classId=${classId}`);
      const data = await res.json();
      setTimetable(data.slots || []);
    } catch {
      toast.error('Failed to fetch timetable');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedClass) return;
    let ignore = false;
    fetch(`/api/timetable?classId=${selectedClass}`)
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) setTimetable(data.slots || []);
      })
      .catch(() => {
        if (!ignore) toast.error('Failed to fetch timetable');
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [selectedClass]);

  function openCreateModal(day = mobileDay, startTime = '09:00') {
    const nextHour = `${String(Math.min(23, parseInt(startTime, 10) + 1)).padStart(2, '0')}:00`;
    setEditingSlotId(null);
    setFormData({
      subject: '',
      teacherId: teachers[0]?.teacherId || '',
      room: '',
      dayOfWeek: day,
      startTime,
      endTime: nextHour,
    });
    setShowModal(true);
  }

  function openEditModal(slot: SlotData) {
    setActiveSlot(null);
    setEditingSlotId(slot._id);
    setFormData({
      subject: slot.subject,
      teacherId: slot.teacherId || teachers[0]?.teacherId || '',
      room: slot.room,
      dayOfWeek: slot.dayOfWeek,
      startTime: slot.startTime,
      endTime: slot.endTime,
    });
    setShowModal(true);
  }

  async function handleSaveSlot(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedClass) return toast.error('Please create or select a class first');
    setSubmitting(true);
    try {
      const url = editingSlotId ? `/api/timetable/${editingSlotId}` : '/api/timetable';
      const method = editingSlotId ? 'PATCH' : 'POST';
      const payload = editingSlotId
        ? formData
        : { ...formData, classId: selectedClass, isActive: true };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        toast.success(editingSlotId ? 'Timetable slot updated' : 'Timetable slot added');
        setShowModal(false);
        setEditingSlotId(null);
        fetchTimetable(selectedClass);
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to save slot');
      }
    } catch {
      toast.error('Error saving slot');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleWindow(slot: SlotData) {
    try {
      const nextOpen = !slot.attendanceWindowOpen;
      const res = await fetch(`/api/timetable/${slot._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toggleWindow: nextOpen, durationMinutes: 20 }),
      });
      if (res.ok) {
        toast.success(nextOpen ? 'Attendance window opened for 20 minutes' : 'Attendance window closed');
        setActiveSlot(null);
        fetchTimetable(selectedClass);
      } else {
        toast.error('Failed to toggle window');
      }
    } catch {
      toast.error('Network error');
    }
  }

  async function handleDeleteSlot(id: string) {
    try {
      const res = await fetch(`/api/timetable/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Slot removed from timetable');
        setActiveSlot(null);
        fetchTimetable(selectedClass);
      } else {
        toast.error('Failed to delete slot');
      }
    } catch {
      toast.error('Error deleting slot');
    }
  }

  const gridMap: Record<number, Record<string, SlotData>> = {};
  timetable.forEach((slot) => {
    const hourKey = `${slot.startTime.slice(0, 2)}:00`;
    if (!gridMap[slot.dayOfWeek]) gridMap[slot.dayOfWeek] = {};
    const matchedTeacher = teachers.find((t) => t.teacherId === String(slot.teacherId));
    const enriched = {
      ...slot,
      teacherName: slot.teacherName || matchedTeacher?.name || 'Faculty',
    };
    gridMap[slot.dayOfWeek][slot.startTime] = enriched;
    if (!gridMap[slot.dayOfWeek][hourKey]) {
      gridMap[slot.dayOfWeek][hourKey] = enriched;
    }
  });

  const displayDays = [1, 2, 3, 4, 5, 6];
  const mobileDaySlots = timetable
    .filter((s) => s.dayOfWeek === mobileDay)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
    .map((s) => ({
      ...s,
      teacherName: s.teacherName || teachers.find((t) => t.teacherId === String(s.teacherId))?.name || 'Faculty',
    }));

  return (
    <div className="main-content animate-fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <CalendarClock size={24} style={{ color: 'var(--accent-light)' }} />
            <span>Timetable <span className="serif-accent">Scheduler</span></span>
          </h1>
          <p>Weekly lecture schedule driving automated attendance windows</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <select className="select" style={{ width: 'auto', minWidth: 150 }} value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
            {classes.length === 0 && <option value="">No classes</option>}
            {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
          <button type="button" className="btn btn-primary" onClick={() => openCreateModal()}>
            <Plus size={16} /> Add Slot
          </button>
        </div>
      </div>

      <div className="alert alert-info" style={{ marginBottom: '1.5rem' }}>
        <Zap size={16} style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent-light)' }} />
        <div style={{ fontSize: '0.84rem' }}>
          Schedule updates apply <strong>immediately</strong>. Tap any slot to edit, manually open/close its attendance window, or remove it.
        </div>
      </div>

      {/* Desktop / Laptop Weekly Grid */}
      <div className="card timetable-desktop-grid" style={{ padding: 0, opacity: loading ? 0.65 : 1 }}>
        <div className="table-wrapper" style={{ border: 'none', borderRadius: 'var(--radius-lg)' }}>
          <table style={{ minWidth: 760 }}>
            <thead>
              <tr>
                <th style={{ width: 84 }}>Time</th>
                {displayDays.map((d) => (
                  <th key={d} style={{ textAlign: 'center' }}>{DAYS[d]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TIMES.map((time) => (
                <tr key={time}>
                  <td className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{time}</td>
                  {displayDays.map((day) => {
                    const slot = gridMap[day]?.[time];
                    return (
                      <td key={day} style={{ padding: '0.4rem', verticalAlign: 'top' }}>
                        {slot ? (
                          <button
                            type="button"
                            onClick={() => setActiveSlot(slot)}
                            style={{
                              width: '100%',
                              textAlign: 'left',
                              background: slot.attendanceWindowOpen ? 'var(--emerald-glow)' : 'var(--accent-glow)',
                              borderRadius: 'var(--radius-sm)',
                              padding: '0.5rem 0.6rem',
                              cursor: 'pointer',
                              border: `1px solid ${slot.attendanceWindowOpen ? 'rgba(16, 185, 129, 0.35)' : 'rgba(59, 130, 246, 0.22)'}`,
                              color: 'var(--text-primary)',
                              transition: 'background-color 0.18s ease, border-color 0.18s ease',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.25rem' }}>
                              <span style={{ fontWeight: 600, fontSize: '0.78rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {slot.subject}
                              </span>
                              {slot.attendanceWindowOpen && <span className="live-dot" />}
                            </div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: 2 }}>{slot.teacherName}</div>
                            <div className="mono" style={{ fontSize: '0.67rem', color: 'var(--text-muted)', marginTop: 1 }}>
                              {slot.room} &middot; {slot.startTime}
                            </div>
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Add slot on ${DAYS[day]} at ${time}`}
                            style={{
                              width: '100%',
                              height: 54,
                              borderRadius: 'var(--radius-sm)',
                              border: '1px dashed var(--glass-border)',
                              background: 'transparent',
                              color: 'var(--text-muted)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              opacity: 0.45,
                            }}
                            onClick={() => openCreateModal(day, time)}
                          >
                            <Plus size={14} />
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Day Agenda View */}
      <div className="timetable-mobile-agenda">
        <div style={{ display: 'flex', gap: '0.4rem', overflowX: 'auto', paddingBottom: '0.5rem', marginBottom: '0.75rem' }}>
          {displayDays.map((d) => (
            <button
              key={d}
              type="button"
              className={`btn btn-sm ${mobileDay === d ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setMobileDay(d)}
              style={{ flex: '1 0 auto' }}
            >
              {DAYS[d]}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
            <span className="spinner" />
          </div>
        ) : mobileDaySlots.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
            <p style={{ marginBottom: '0.75rem' }}>No lectures scheduled for {DAYS[mobileDay]}.</p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => openCreateModal(mobileDay, '09:00')}>
              <Plus size={14} /> Add {DAYS[mobileDay]} Slot
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            {mobileDaySlots.map((slot) => (
              <button
                key={slot._id}
                type="button"
                className="card"
                onClick={() => setActiveSlot(slot)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  cursor: 'pointer',
                  borderColor: slot.attendanceWindowOpen ? 'rgba(16, 185, 129, 0.35)' : 'var(--glass-border)',
                  padding: '1rem',
                  color: 'var(--text-primary)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.96rem' }}>{slot.subject}</span>
                  <span className={`badge ${slot.attendanceWindowOpen ? 'badge-success' : 'badge-neutral'}`}>
                    {slot.attendanceWindowOpen ? 'Live' : 'Closed'}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>{slot.teacherName}</div>
                <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  {slot.startTime} – {slot.endTime} &middot; Room {slot.room}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Slot Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0 }}>{editingSlotId ? 'Edit Timetable Slot' : 'Add Timetable Slot'}</h3>
              <button type="button" onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveSlot} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div className="form-group">
                <label className="form-label">Subject Name</label>
                <input className="input" required placeholder="e.g. Database Systems" value={formData.subject} onChange={(e) => setFormData({ ...formData, subject: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Faculty Instructor</label>
                <select className="select" required value={formData.teacherId} onChange={(e) => setFormData({ ...formData, teacherId: e.target.value })}>
                  <option value="">Select instructor</option>
                  {teachers.map((t) => (
                    <option key={t.teacherId} value={t.teacherId}>{t.name} ({t.email})</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Room / Lab</label>
                <input className="input" required placeholder="e.g. Lab-3" value={formData.room} onChange={(e) => setFormData({ ...formData, room: e.target.value })} />
              </div>
              <div className="grid-2" style={{ gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Day</label>
                  <select className="select" value={formData.dayOfWeek} onChange={(e) => setFormData({ ...formData, dayOfWeek: Number(e.target.value) })}>
                    {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Start Time</label>
                  <input className="input mono" type="time" required value={formData.startTime} onChange={(e) => setFormData({ ...formData, startTime: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">End Time</label>
                <input className="input mono" type="time" required value={formData.endTime} onChange={(e) => setFormData({ ...formData, endTime: e.target.value })} />
              </div>
              <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end', marginTop: '0.4rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <><span className="spinner" /> Saving...</> : editingSlotId ? 'Update Slot' : 'Save Slot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Slot Detail / Action Modal */}
      {activeSlot && (
        <div className="modal-overlay" onClick={() => setActiveSlot(null)}>
          <div className="modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ margin: 0 }}>{activeSlot.subject}</h3>
                <span className={`badge ${activeSlot.attendanceWindowOpen ? 'badge-success' : 'badge-neutral'}`} style={{ marginTop: '0.4rem' }}>
                  {activeSlot.attendanceWindowOpen ? 'Window Open' : 'Window Closed'}
                </span>
              </div>
              <button type="button" onClick={() => setActiveSlot(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', padding: '0.9rem', background: 'var(--glass)', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)', marginBottom: '1.25rem', fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <User size={15} style={{ color: 'var(--text-muted)' }} />
                <span>{activeSlot.teacherName}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Clock size={15} style={{ color: 'var(--text-muted)' }} />
                <span className="mono">{DAYS[activeSlot.dayOfWeek]} &middot; {activeSlot.startTime} – {activeSlot.endTime}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MapPin size={15} style={{ color: 'var(--text-muted)' }} />
                <span>Room {activeSlot.room}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'space-between' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleToggleWindow(activeSlot)}>
                <Radio size={14} /> {activeSlot.attendanceWindowOpen ? 'Close Window' : 'Open (20m)'}
              </button>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEditModal(activeSlot)}>
                  <Pencil size={13} /> Edit
                </button>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteSlot(activeSlot._id)}>
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
