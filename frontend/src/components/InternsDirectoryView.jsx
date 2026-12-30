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
  Clock,
  Check,
  XCircle,
} from 'lucide-react';
import { crmApi } from '../api/client';
import { getInitials, statusBadgeClass } from '../utils/format';
import { toStudentCode } from './PortalAuthView';
import { DOMAIN_COURSES } from './StudentDomainView';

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
  const [assigningId, setAssigningId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [approvingId, setApprovingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [banner, setBanner] = useState('');

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    college: '',
    mentor_name: 'Arjun Mehta',
    batch: 'Winter-2026-B',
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
        mentor_name: form.mentor_name,
        batch: form.batch,
      });

      const createdIntern = createdRes?.intern;
      setShowAdd(false);
      const loginCode = createdIntern?.intern_code ? toStudentCode(createdIntern.intern_code) : 'stu';
      setBanner(
        `Added student "${form.full_name}" (Student Login ID: ${loginCode} · Pass: 1234). Student can now pick their Domain!`
      );
      setForm({
        full_name: '',
        email: '',
        college: '',
        mentor_name: 'Arjun Mehta',
        batch: 'Winter-2026-B',
      });
      await onRefreshAll();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDirectAssignClass = async (student) => {
    setAssigningId(student.id);
    setErrorMsg('');
    try {
      const existingClassIds = new Set(
        enrollments
          .filter((e) => Number(e.intern_id) === Number(student.id))
          .map((e) => Number(e.class_id))
      );

      const preferredDomain =
        student.requested_domain ||
        (student.track && student.track !== 'Pending Domain' ? student.track : '');

      const domainMatchedClass = preferredDomain
        ? classes.find(
            (c) =>
              String(c.category || '').toLowerCase() === preferredDomain.toLowerCase() &&
              !existingClassIds.has(Number(c.id))
          )
        : null;

      if (domainMatchedClass) {
        await crmApi.enrollStudentsInClass(Number(domainMatchedClass.id), {
          intern_id: Number(student.id),
        });
        setBanner(
          `Assigned "${domainMatchedClass.title}" to "${student.full_name}" — Student can start playing now!`
        );
      } else if (preferredDomain && existingClassIds.size === 0) {
        await crmApi.approveInternDomain(Number(student.id), {
          action: 'approve',
          domain: preferredDomain,
        });
        setBanner(
          `Assigned "${preferredDomain}" (100 Coding Levels) to "${student.full_name}" — Student can start playing now!`
        );
      } else {
        const nextAvailableClass = classes.find((c) => !existingClassIds.has(Number(c.id)));
        if (nextAvailableClass) {
          await crmApi.enrollStudentsInClass(Number(nextAvailableClass.id), {
            intern_id: Number(student.id),
          });
          setBanner(
            `Assigned "${nextAvailableClass.title}" to "${student.full_name}" — Student can start playing now!`
          );
        } else {
          const enrolledCats = new Set(
            enrollments
              .filter((e) => Number(e.intern_id) === Number(student.id))
              .map((e) => String(e.class_category || '').toLowerCase())
          );
          const nextDomain =
            DOMAIN_COURSES.find((d) => !enrolledCats.has(d.name.toLowerCase()))?.name ||
            preferredDomain ||
            'Java';
          await crmApi.approveInternDomain(Number(student.id), {
            action: 'approve',
            domain: nextDomain,
          });
          setBanner(
            `Assigned "${nextDomain}" (100 Coding Levels) to "${student.full_name}" — Student can start playing now!`
          );
        }
      }
      await onRefreshAll();
    } catch (err) {
      setErrorMsg(err.message);
      alert(err.message);
    } finally {
      setAssigningId(null);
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

  const handleDomainDecision = async (student, action) => {
    setApprovingId(student.id);
    setErrorMsg('');
    try {
      const res = await crmApi.approveInternDomain(student.id, {
        action,
        domain: student.requested_domain || student.track,
      });
      setBanner(
        res?.message ||
          (action === 'approve'
            ? `Approved ${student.requested_domain} for ${student.full_name}!`
            : `Rejected domain request for ${student.full_name}.`)
      );
      await onRefreshAll();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setApprovingId(null);
    }
  };

  const tracks = ['All', ...DOMAIN_COURSES.map((d) => d.name)];
  const pendingDomainStudents = interns.filter((i) => i.domain_status === 'pending');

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

      {/* Pending Student Domain Approval Queue */}
      {pendingDomainStudents.length > 0 && (
        <div
          className="card"
          style={{
            borderColor: 'rgba(245, 158, 11, 0.55)',
            background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.12), rgba(17, 20, 38, 0.96))',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div>
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fde68a' }}>
                <Clock size={17} color="#fbbf24" /> Pending Student Domain Approvals ({pendingDomainStudents.length})
              </h3>
              <p className="card-subtitle">
                Accept a student&apos;s chosen domain to automatically unlock 100 domain-specific coding escape levels for them!
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {pendingDomainStudents.map((stu) => {
              const stuCode = toStudentCode(stu.intern_code);
              return (
                <div
                  key={stu.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    flexWrap: 'wrap',
                    padding: '10px 14px',
                    borderRadius: 12,
                    background: 'rgba(13, 16, 34, 0.85)',
                    border: '1px solid rgba(245, 158, 11, 0.35)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="avatar-circle" style={{ width: 32, height: 32, fontSize: 11, background: stu.avatar_color || '#8b5cf6' }}>
                      {getInitials(stu.full_name)}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                        {stu.full_name}{' '}
                        <span className="badge badge-cyan font-mono" style={{ fontSize: 10 }}>{stuCode}</span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        Chosen Domain:{' '}
                        <strong style={{ color: '#22d3ee' }}>{stu.requested_domain}</strong> · {stu.college}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      disabled={approvingId === stu.id}
                      onClick={() => handleDomainDecision(stu, 'approve')}
                    >
                      <Check size={14} />{' '}
                      {approvingId === stu.id
                        ? 'Approving...'
                        : `Approve "${stu.requested_domain}" & Assign 100 Levels`}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      disabled={approvingId === stu.id}
                      onClick={() => handleDomainDecision(stu, 'reject')}
                    >
                      <XCircle size={14} /> Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Students Table with Class Assignment, Level Progress & Scores */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Manage Company Interns ({filtered.length})</h3>
            <p className="card-subtitle">
              Add interns, approve their chosen Domains, enroll into Coding Escape Room classes, and track progress &amp; XP scores
            </p>
          </div>
        </div>

        <div className="table-wrap">
          <table className="crm-table table">
            <thead>
              <tr>
                <th>Student &amp; Login ID</th>
                <th>Track &amp; Batch</th>
                <th>Student Domain Status</th>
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
                      {intern.domain_status === 'pending' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                          <span className="badge badge-amber" style={{ fontSize: 11 }}>
                            <Clock size={11} /> Pending: {intern.requested_domain}
                          </span>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              style={{ padding: '3px 8px', fontSize: 11 }}
                              disabled={approvingId === intern.id}
                              onClick={() => handleDomainDecision(intern, 'approve')}
                            >
                              <Check size={11} /> Accept
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              style={{ padding: '3px 8px', fontSize: 11 }}
                              disabled={approvingId === intern.id}
                              onClick={() => handleDomainDecision(intern, 'reject')}
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ) : intern.domain_status === 'approved' ? (
                        <span className="badge badge-emerald" style={{ fontSize: 11 }}>
                          <CheckCircle2 size={11} /> Approved: {intern.requested_domain || intern.track}
                        </span>
                      ) : intern.domain_status === 'rejected' ? (
                        <span className="badge badge-rose" style={{ fontSize: 11 }}>
                          Rejected ({intern.requested_domain || '—'})
                        </span>
                      ) : (
                        <span className="badge badge-violet" style={{ fontSize: 11 }}>
                          Awaiting Student Choice
                        </span>
                      )}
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
                          disabled={assigningId === intern.id}
                          onClick={() => handleDirectAssignClass(intern)}
                        >
                          <GraduationCap size={13} />{' '}
                          {assigningId === intern.id
                            ? 'Assigning...'
                            : primaryEnr
                            ? 'Assign Class'
                            : 'Enroll'}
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
                  <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: 28 }}>
                    No students found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Student Modal */}
      {showAdd && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 17 }}>Add Student</h3>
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
    </div>
  );
}
