import React, { useState } from 'react';
import {
  Plus,
  Play,
  FileText,
  RotateCcw,
  X,
  Lock,
} from 'lucide-react';
import { crmApi } from '../api/client';
import {
  difficultyBadgeClass,
  formatDuration,
  getInitials,
  statusBadgeClass,
} from '../utils/format';

export default function AttemptsPipelineView({
  attempts,
  interns,
  rooms,
  onLaunchArena,
  onRefreshAll,
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [roomFilter, setRoomFilter] = useState('0');
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [editingAttempt, setEditingAttempt] = useState(null);
  const [assignForm, setAssignForm] = useState({
    intern_id: '',
    room_id: '',
    status: 'Not Started',
    mentor_notes: '',
  });
  const [notesDraft, setNotesDraft] = useState('');
  const [statusDraft, setStatusDraft] = useState('In Progress');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const filtered = attempts.filter((a) => {
    if (statusFilter !== 'All' && a.status !== statusFilter) return false;
    if (roomFilter !== '0' && String(a.room_id) !== roomFilter) return false;
    return true;
  });

  const openAssign = () => {
    setAssignForm({
      intern_id: interns[0] ? String(interns[0].id) : '',
      room_id: rooms[0] ? String(rooms[0].id) : '',
      status: 'Not Started',
      mentor_notes: '',
    });
    setErrorMsg('');
    setShowAssignModal(true);
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      await crmApi.startAttempt({
        intern_id: Number(assignForm.intern_id),
        room_id: Number(assignForm.room_id),
        status: assignForm.status,
        mentor_notes: assignForm.mentor_notes,
      });
      setShowAssignModal(false);
      onRefreshAll();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const openMentorDrawer = (attempt) => {
    setEditingAttempt(attempt);
    setNotesDraft(attempt.mentor_notes || '');
    setStatusDraft(attempt.status);
    setErrorMsg('');
  };

  const handleSaveMentorReview = async (resetRun = false) => {
    if (!editingAttempt) return;
    setSaving(true);
    setErrorMsg('');
    try {
      await crmApi.updateAttempt(editingAttempt.id, {
        mentor_notes: notesDraft,
        status: resetRun ? 'Not Started' : statusDraft,
        reset: resetRun,
      });
      setEditingAttempt(null);
      onRefreshAll();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const statuses = ['All', 'Not Started', 'In Progress', 'Escaped', 'Locked Out'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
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
          <div className="filter-bar">
            {statuses.map((st) => (
              <button
                key={st}
                className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}

            <select
              className="select"
              style={{ width: 220 }}
              value={roomFilter}
              onChange={(e) => setRoomFilter(e.target.value)}
            >
              <option value="0">All Escape Rooms</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.room_code} — {r.title}
                </option>
              ))}
            </select>
          </div>

          <button className="btn btn-primary" onClick={openAssign}>
            <Plus size={15} /> Assign Intern to Room
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Escape Room Evaluation Pipeline ({filtered.length})</h3>
            <p className="card-subtitle">
              Track internship students across coding locks, review mentor notes, or unlock retries
            </p>
          </div>
        </div>

        <div className="table-wrap">
          <table className="crm-table">
            <thead>
              <tr>
                <th>Intern &amp; Mentor</th>
                <th>Escape Room</th>
                <th>Progress</th>
                <th>Status</th>
                <th>Score / Hints</th>
                <th>Elapsed</th>
                <th>Mentor Notes</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => {
                const total = Math.max(1, Number(a.total_stages) || 1);
                const stageNum = Number(a.current_stage) || 1;
                const pct =
                  a.status === 'Escaped'
                    ? 100
                    : a.status === 'Not Started'
                    ? 0
                    : Math.min(95, Math.round(((stageNum - 1) / total) * 100));

                return (
                  <tr key={a.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div
                          className="avatar-circle"
                          style={{ background: a.avatar_color || '#10b981' }}
                        >
                          {getInitials(a.intern_name)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600 }}>{a.intern_name}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                            {a.track} · Mentor: {a.mentor_name}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{a.room_title}</div>
                      <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                        <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {a.room_code}
                        </span>
                        <span className={difficultyBadgeClass(a.difficulty)}>
                          {a.difficulty}
                        </span>
                      </div>
                    </td>
                    <td style={{ minWidth: 140 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 11.5,
                          marginBottom: 4,
                        }}
                      >
                        <span>
                          Stage {stageNum}/{total}
                        </span>
                        <span className="font-mono">{pct}%</span>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </td>
                    <td>
                      <span className={statusBadgeClass(a.status)}>{a.status}</span>
                    </td>
                    <td>
                      <div className="font-mono" style={{ fontWeight: 600 }}>
                        {a.score} / {a.max_points}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        Hints: {a.hints_used}/{a.max_hints}
                      </div>
                    </td>
                    <td className="font-mono">{formatDuration(a.elapsed_seconds)}</td>
                    <td style={{ maxWidth: 210 }}>
                      <span
                        style={{
                          fontSize: 12,
                          color: a.mentor_notes ? 'var(--text-secondary)' : 'var(--text-muted)',
                        }}
                      >
                        {a.mentor_notes || 'No mentor note yet'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          className="btn btn-sm btn-cyan"
                          onClick={() => onLaunchArena(a.id)}
                          title="Open in Escape Room Arena"
                        >
                          <Play size={13} /> Arena
                        </button>
                        <button
                          className="btn btn-sm"
                          onClick={() => openMentorDrawer(a)}
                          title="Mentor Review & Unlock"
                        >
                          <FileText size={13} /> Review
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: 28 }}>
                    No escape room attempts match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Assign Modal */}
      {showAssignModal && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 17 }}>Assign Intern to Coding Escape Room</h3>
              <button className="btn btn-sm" onClick={() => setShowAssignModal(false)}>
                <X size={14} />
              </button>
            </div>
            {errorMsg && <div className="badge badge-rose">{errorMsg}</div>}
            <form onSubmit={handleAssignSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="field-label">Intern</label>
                <select
                  className="select"
                  value={assignForm.intern_id}
                  onChange={(e) => setAssignForm({ ...assignForm, intern_id: e.target.value })}
                  required
                >
                  {interns.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.intern_code} — {i.full_name} ({i.track})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-grid-2">
                <div>
                  <label className="field-label">Escape Room</label>
                  <select
                    className="select"
                    value={assignForm.room_id}
                    onChange={(e) => setAssignForm({ ...assignForm, room_id: e.target.value })}
                    required
                  >
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.room_code} — {r.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="field-label">Initial Status</label>
                  <select
                    className="select"
                    value={assignForm.status}
                    onChange={(e) => setAssignForm({ ...assignForm, status: e.target.value })}
                  >
                    <option value="Not Started">Not Started (Queued)</option>
                    <option value="In Progress">In Progress (Active)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="field-label">Mentor Assignment Note</label>
                <textarea
                  className="textarea"
                  rows={3}
                  placeholder="e.g. Evaluate React hooks debugging speed before sprint allocation..."
                  value={assignForm.mentor_notes}
                  onChange={(e) => setAssignForm({ ...assignForm, mentor_notes: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn" onClick={() => setShowAssignModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Assigning...' : 'Assign Session'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mentor Review Modal */}
      {editingAttempt && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: 17 }}>Mentor Evaluation &amp; Room Override</h3>
                <p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                  {editingAttempt.intern_name} · {editingAttempt.room_title}
                </p>
              </div>
              <button className="btn btn-sm" onClick={() => setEditingAttempt(null)}>
                <X size={14} />
              </button>
            </div>
            {errorMsg && <div className="badge badge-rose">{errorMsg}</div>}
            <div>
              <label className="field-label">Attempt Status</label>
              <select
                className="select"
                value={statusDraft}
                onChange={(e) => setStatusDraft(e.target.value)}
              >
                <option value="Not Started">Not Started</option>
                <option value="In Progress">In Progress</option>
                <option value="Escaped">Escaped</option>
                <option value="Locked Out">Locked Out</option>
              </select>
            </div>
            <div>
              <label className="field-label">Mentor CRM Notes</label>
              <textarea
                className="textarea"
                rows={4}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Write evaluation feedback, strengths, or follow-up mentoring tasks..."
              />
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <button
                type="button"
                className="btn btn-amber"
                onClick={() => handleSaveMentorReview(true)}
                disabled={saving}
              >
                <RotateCcw size={14} /> Unlock &amp; Reset Attempt
              </button>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn" onClick={() => setEditingAttempt(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleSaveMentorReview(false)}
                  disabled={saving}
                >
                  <Lock size={14} /> Save Review
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
