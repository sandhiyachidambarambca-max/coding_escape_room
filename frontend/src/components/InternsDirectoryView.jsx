import React, { useState } from 'react';
import {
  UserPlus,
  Search,
  Trash2,
  X,
  GraduationCap,
  ArrowRight,
  CheckCircle2,
  Trophy,
  Zap,
  Users,
} from 'lucide-react';
import { crmApi } from '../api/client';
import { getInitials, statusBadgeClass } from '../utils/format';
import { toStudentCode } from './PortalAuthView';

export default function InternsDirectoryView({
  interns = [],
  classes = [],
  enrollments = [],
  onLaunchStudentTrack,
  onRefreshAll,
}) {
  const [search, setSearch] = useState('');
  const [trackFilter, setTrackFilter] = useState('All');
  const [showAdd, setShowAdd] = useState(false);
  const [assignModalStudent, setAssignModalStudent] = useState(null);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [banner, setBanner] = useState('');

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    college: '',
    track: 'Full-Stack',
    mentor_name: 'Arjun Mehta',
    batch: 'Winter-2026-B',
    enroll_class_id: '',
  });

  const filtered = interns.filter((i, idx) => {
    const q = search.trim().toLowerCase();
    const simpleId = toStudentCode(i.intern_code, idx).toLowerCase();
    if (q) {
      const hay = `${i.full_name} ${i.intern_code} ${simpleId} ${i.email} ${i.college}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (trackFilter !== 'All' && i.track !== trackFilter) return false;
    return true;
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      const createdRes = await crmApi.createIntern({
        full_name: form.full_name,
        email: form.email,
        college: form.college,
        track: form.track,
        mentor_name: form.mentor_name,
        batch: form.batch,
      });

      const createdIntern = createdRes?.intern;
      if (createdIntern?.id && form.enroll_class_id) {
        await crmApi.enrollStudentsInClass(Number(form.enroll_class_id), {
          intern_id: Number(createdIntern.id),
        });
      }

      setShowAdd(false);
      setBanner(
        form.enroll_class_id
          ? `Added student "${form.full_name}" & enrolled into selected Class (Level 1 unlocked)!`
          : `Added student "${form.full_name}" to directory!`
      );
      setForm({
        full_name: '',
        email: '',
        college: '',
        track: 'Full-Stack',
        mentor_name: 'Arjun Mehta',
        batch: 'Winter-2026-B',
        enroll_class_id: '',
      });
      await onRefreshAll();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const openAssignClassModal = (student) => {
    const existingClassIds = new Set(
      enrollments
        .filter((e) => Number(e.intern_id) === Number(student.id))
        .map((e) => Number(e.class_id))
    );
    const available = classes.find((c) => !existingClassIds.has(Number(c.id))) || classes[0];
    setAssignModalStudent(student);
    setSelectedClassId(available ? String(available.id) : '');
    setErrorMsg('');
  };

  const handleAssignClassSubmit = async (e) => {
    e.preventDefault();
    if (!assignModalStudent || !selectedClassId) return;
    setSaving(true);
    setErrorMsg('');
    try {
      await crmApi.enrollStudentsInClass(Number(selectedClassId), {
        intern_id: Number(assignModalStudent.id),
      });
      const cls = classes.find((c) => Number(c.id) === Number(selectedClassId));
      setBanner(
        `Assigned & enrolled "${assignModalStudent.full_name}" into "${cls?.title || 'Class'}" at Level 1!`
      );
      setAssignModalStudent(null);
      await onRefreshAll();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (internId, newStatus) => {
    try {
      await crmApi.updateIntern(internId, { status: newStatus });
      onRefreshAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDelete = async (intern) => {
    if (!window.confirm(`Remove ${intern.full_name} (${intern.intern_code}) from students?`)) {
      return;
    }
    try {
      await crmApi.deleteIntern(intern.id);
      onRefreshAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const tracks = ['All', 'Full-Stack', 'Backend PHP', 'Frontend React', 'DevOps & DB'];

  const totalStudents = interns.length;
  const totalEnrolled = new Set(enrollments.map((e) => Number(e.intern_id))).size;
  const totalCompleted100 = enrollments.filter((e) => e.status === 'Completed').length;
  const totalXpAll = enrollments.reduce((acc, e) => acc + (Number(e.total_score) || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Student Management KPI Summary */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span>Total Students</span>
            <span className="kpi-icon" style={{ background: 'var(--accent-cyan-soft)', color: '#22d3ee' }}>
              <Users size={18} />
            </span>
          </div>
          <div className="kpi-value">{totalStudents}</div>
          <div className="kpi-foot">Active student accounts (stu1..stu{totalStudents})</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-top">
            <span>Enrolled in Classes</span>
            <span className="kpi-icon" style={{ background: 'var(--accent-violet-soft)', color: '#c084fc' }}>
              <GraduationCap size={18} />
            </span>
          </div>
          <div className="kpi-value">{totalEnrolled}</div>
          <div className="kpi-foot">Assigned to 100-level coding classes</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-top">
            <span>100/100 Cleared</span>
            <span className="kpi-icon" style={{ background: 'var(--accent-amber-soft)', color: '#fbbf24' }}>
              <Trophy size={18} />
            </span>
          </div>
          <div className="kpi-value">{totalCompleted100}</div>
          <div className="kpi-foot">Qualified for Company Rewards</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-top">
            <span>Total Class XP</span>
            <span className="kpi-icon" style={{ background: 'var(--accent-emerald-soft)', color: '#34d399' }}>
              <Zap size={18} />
            </span>
          </div>
          <div className="kpi-value">{totalXpAll.toLocaleString()}</div>
          <div className="kpi-foot">Combined coding points earned</div>
        </div>
      </div>

      {/* Filter & Add Student Toolbar */}
      <div className="card">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div className="filter-bar" style={{ flex: 1 }}>
            <div style={{ position: 'relative', minWidth: 240, flex: 1, maxWidth: 340 }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                className="input"
                style={{ paddingLeft: 34 }}
                placeholder="Search student name, stu1, INT code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {tracks.map((tr) => (
              <button
                key={tr}
                className={`btn btn-sm ${trackFilter === tr ? 'btn-primary' : ''}`}
                onClick={() => setTrackFilter(tr)}
              >
                {tr}
              </button>
            ))}
          </div>

          <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
            <UserPlus size={15} /> Add Student
          </button>
        </div>
      </div>

      {banner && (
        <div
          className="card"
          style={{
            padding: '11px 16px',
            borderColor: 'rgba(16, 185, 129, 0.5)',
            background: 'rgba(16, 185, 129, 0.12)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <CheckCircle2 size={16} color="#34d399" /> {banner}
          </span>
          <button type="button" className="btn btn-sm" onClick={() => setBanner('')}>
            <X size={12} />
          </button>
        </div>
      )}

      {/* Students Table with Class Assignment, Level Progress & Scores */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Manage Company Interns ({filtered.length})</h3>
            <p className="card-subtitle">
              Add interns, enroll into Coding Escape Room classes, assign level sets, and track progress &amp; XP scores
            </p>
          </div>
        </div>

        <div className="table-wrap">
          <table className="crm-table table">
            <thead>
              <tr>
                <th>Student &amp; Login ID</th>
                <th>Track &amp; Batch</th>
                <th>Assigned Class</th>
                <th>100-Level Progress</th>
                <th>XP Score</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((intern, idx) => {
                const simpleId = toStudentCode(intern.intern_code, idx);
                const studentEnrollments = enrollments.filter(
                  (e) => Number(e.intern_id) === Number(intern.id)
                );
                const primaryEnr = studentEnrollments[0] || null;
                const done = Number(primaryEnr?.completed_levels) || 0;
                const totalLvls = Math.max(1, Number(primaryEnr?.total_levels) || 100);
                const pct = primaryEnr ? Math.round((done / totalLvls) * 100) : 0;
                const totalScore =
                  studentEnrollments.reduce((acc, e) => acc + (Number(e.total_score) || 0), 0) +
                  (Number(intern.total_score) || 0);

                return (
                  <tr key={intern.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div
                          className="avatar-circle"
                          style={{ background: intern.avatar_color || '#10b981' }}
                        >
                          {getInitials(intern.full_name)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span>{intern.full_name}</span>
                            <span className="badge badge-cyan font-mono" style={{ fontSize: 10 }}>
                              {simpleId}
                            </span>
                          </div>
                          <div className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {intern.intern_code} · {intern.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-violet" style={{ marginBottom: 4 }}>
                        {intern.track}
                      </span>
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                        {intern.college} · {intern.batch}
                      </div>
                    </td>
                    <td>
                      {primaryEnr ? (
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 12.5 }}>
                            {primaryEnr.class_title}
                          </div>
                          <div style={{ fontSize: 11, color: '#22d3ee' }}>
                            Lv. {primaryEnr.current_level} active
                            {studentEnrollments.length > 1
                              ? ` (+${studentEnrollments.length - 1} more)`
                              : ''}
                          </div>
                        </div>
                      ) : (
                        <span className="badge badge-amber">Not Enrolled</span>
                      )}
                    </td>
                    <td style={{ minWidth: 155 }}>
                      {primaryEnr ? (
                        <>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                            <span>
                              {done} / {totalLvls} Lvls
                            </span>
                            <span className="font-mono">{pct}%</span>
                          </div>
                          <div className="xp-progress-track">
                            <div className="xp-progress-fill" style={{ width: `${pct}%` }} />
                          </div>
                        </>
                      ) : (
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          Assign a class to start
                        </span>
                      )}
                    </td>
                    <td className="font-mono" style={{ fontWeight: 700, color: '#34d399' }}>
                      {totalScore.toLocaleString()} XP
                    </td>
                    <td>
                      <select
                        className="select"
                        style={{ width: 132, padding: '5px 8px', fontSize: 12 }}
                        value={intern.status}
                        onChange={(e) => handleStatusChange(intern.id, e.target.value)}
                      >
                        <option value="Active">Active</option>
                        <option value="Under Review">Under Review</option>
                        <option value="Cleared">Cleared</option>
                      </select>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => openAssignClassModal(intern)}
                        >
                          <GraduationCap size={13} /> {primaryEnr ? 'Assign Class' : 'Enroll'}
                        </button>
                        {primaryEnr && onLaunchStudentTrack && (
                          <button
                            type="button"
                            className="btn btn-sm btn-cyan"
                            onClick={() => onLaunchStudentTrack(primaryEnr.id)}
                          >
                            Track <ArrowRight size={13} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(intern)}
                          title="Delete student"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: 28 }}>
                    No students found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add & Enroll Student Modal */}
      {showAdd && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 17 }}>Add &amp; Enroll Student</h3>
              <button className="btn btn-sm" onClick={() => setShowAdd(false)}>
                <X size={14} />
              </button>
            </div>
            {errorMsg && <div className="badge badge-rose">{errorMsg}</div>}
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-grid-2">
                <div>
                  <label className="field-label">Full Name</label>
                  <input
                    className="input"
                    required
                    placeholder="e.g. Karthikeyan M"
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="field-label">Email</label>
                  <input
                    type="email"
                    className="input"
                    required
                    placeholder="karthik.m@students.dev"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-grid-2">
                <div>
                  <label className="field-label">College / Institution</label>
                  <input
                    className="input"
                    required
                    placeholder="e.g. Anna University CEG"
                    value={form.college}
                    onChange={(e) => setForm({ ...form, college: e.target.value })}
                  />
                </div>
                <div>
                  <label className="field-label">Skill Track</label>
                  <select
                    className="select"
                    value={form.track}
                    onChange={(e) => setForm({ ...form, track: e.target.value })}
                  >
                    <option value="Full-Stack">Full-Stack</option>
                    <option value="Backend PHP">Backend PHP</option>
                    <option value="Frontend React">Frontend React</option>
                    <option value="DevOps & DB">DevOps &amp; DB</option>
                  </select>
                </div>
              </div>
              <div className="form-grid-2">
                <div>
                  <label className="field-label">Assigned Mentor</label>
                  <input
                    className="input"
                    required
                    value={form.mentor_name}
                    onChange={(e) => setForm({ ...form, mentor_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="field-label">Batch</label>
                  <input
                    className="input"
                    required
                    value={form.batch}
                    onChange={(e) => setForm({ ...form, batch: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="field-label">Assign &amp; Enroll in Class Immediately (Optional)</label>
                <select
                  className="select"
                  value={form.enroll_class_id}
                  onChange={(e) => setForm({ ...form, enroll_class_id: e.target.value })}
                >
                  <option value="">-- Add to Directory Only --</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.class_code} — {c.title} ({c.level_count || c.total_levels} Levels)
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn" onClick={() => setShowAdd(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Add Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Class / Enroll Modal */}
      {assignModalStudent && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: 460 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 17 }}>Assign Class &amp; Enroll Student</h3>
              <button className="btn btn-sm" onClick={() => setAssignModalStudent(null)}>
                <X size={14} />
              </button>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Student: <strong style={{ color: '#f8fafc' }}>{assignModalStudent.full_name}</strong> ({assignModalStudent.intern_code})
            </div>
            {errorMsg && <div className="badge badge-rose">{errorMsg}</div>}
            <form onSubmit={handleAssignClassSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="field-label">Select 100-Level Class</label>
                <select
                  className="select"
                  required
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                >
                  <option value="">Choose class...</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.class_code} — {c.title} ({c.level_count || c.total_levels} Levels)
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn" onClick={() => setAssignModalStudent(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving || !selectedClassId}>
                  {saving ? 'Enrolling...' : 'Enroll at Level 1'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
