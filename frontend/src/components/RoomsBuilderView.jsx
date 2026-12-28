import React, { useState } from 'react';
import { Plus, Power, Layers, Clock, Lightbulb, X, Trash2 } from 'lucide-react';
import { crmApi } from '../api/client';
import { difficultyBadgeClass } from '../utils/format';

const EMPTY_STAGE = () => ({
  stage_title: '',
  puzzle_type: 'Bug Fix',
  prompt: '',
  broken_code: '',
  hint_text: '',
  expected_answer: '',
  points: 100,
});

export default function RoomsBuilderView({ rooms, onRefreshAll }) {
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [form, setForm] = useState({
    title: '',
    category: 'Backend PHP',
    difficulty: 'Medium',
    time_limit_mins: 25,
    max_hints: 3,
    description: '',
    stages: [EMPTY_STAGE()],
  });

  const handleToggle = async (roomId) => {
    try {
      await crmApi.toggleRoom(roomId);
      onRefreshAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const updateStage = (idx, key, val) => {
    setForm((prev) => {
      const next = [...prev.stages];
      next[idx] = { ...next[idx], [key]: val };
      return { ...prev, stages: next };
    });
  };

  const addStage = () => {
    setForm((prev) => ({ ...prev, stages: [...prev.stages, EMPTY_STAGE()] }));
  };

  const removeStage = (idx) => {
    setForm((prev) => ({
      ...prev,
      stages: prev.stages.filter((_, i) => i !== idx),
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      await crmApi.createRoom(form);
      setShowCreate(false);
      setForm({
        title: '',
        category: 'Backend PHP',
        difficulty: 'Medium',
        time_limit_mins: 25,
        max_hints: 3,
        description: '',
        stages: [EMPTY_STAGE()],
      });
      onRefreshAll();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h3 className="card-title">Boss Quests &amp; Escape Chambers ({rooms.length})</h3>
            <p className="card-subtitle">
              Configure progressive debugging chambers and security locks for student batches
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
            <Plus size={15} /> Create Boss Quest
          </button>
        </div>
      </div>

      <div className="grid-rooms">
        {rooms.map((room) => {
          const isActive = Number(room.is_active) === 1;
          const attempts = Number(room.attempt_count) || 0;
          const escaped = Math.min(attempts, Number(room.escaped_count) || 0);
          return (
            <div key={room.id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="font-mono" style={{ fontSize: 12, color: '#22d3ee' }}>
                  {room.room_code}
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <span className={difficultyBadgeClass(room.difficulty)}>{room.difficulty}</span>
                  <span className={`badge ${isActive ? 'badge-emerald' : 'badge-slate'}`}>
                    {isActive ? 'Active' : 'Paused'}
                  </span>
                </div>
              </div>

              <div>
                <h3 style={{ fontSize: 16.5, marginBottom: 4 }}>{room.title}</h3>
                <div style={{ fontSize: 12, color: '#c4b5fd', marginBottom: 8 }}>{room.category}</div>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
                  {room.description}
                </p>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 10,
                  fontSize: 12,
                  color: 'var(--text-secondary)',
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'var(--bg-elevated)',
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
                  <Layers size={14} color="#22d3ee" /> {room.stage_count} Locks
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
                  <Clock size={14} color="#fbbf24" /> {room.time_limit_mins} mins
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
                  <Lightbulb size={14} color="#34d399" /> {room.max_hints} hints
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {(room.stages || []).map((st) => (
                  <div
                    key={st.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      fontSize: 12,
                      padding: '8px 11px',
                      borderRadius: 9,
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid rgba(139, 92, 246, 0.12)',
                    }}
                  >
                    <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      <strong>#{st.stage_order}</strong> {st.stage_title}
                    </span>
                    <span
                      className="font-mono"
                      style={{ color: '#34d399', whiteSpace: 'nowrap', flexShrink: 0, fontWeight: 700 }}
                    >
                      {st.points} pts
                    </span>
                  </div>
                ))}
              </div>

              <div
                style={{
                  marginTop: 'auto',
                  paddingTop: 12,
                  borderTop: '1px solid var(--border-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {escaped}/{attempts} students escaped
                </span>
                <button
                  className={`btn btn-sm ${isActive ? 'btn-amber' : 'btn-primary'}`}
                  onClick={() => handleToggle(room.id)}
                >
                  <Power size={13} /> {isActive ? 'Pause Room' : 'Activate'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create Room Modal */}
      {showCreate && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: 740 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 18 }}>Create New Coding Escape Room</h3>
              <button className="btn btn-sm" onClick={() => setShowCreate(false)}>
                <X size={14} />
              </button>
            </div>
            {errorMsg && <div className="badge badge-rose">{errorMsg}</div>}
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-grid-2">
                <div>
                  <label className="field-label">Room Title</label>
                  <input
                    className="input"
                    required
                    placeholder="e.g. Gate 500: Broken PDO Transaction"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="field-label">Category</label>
                  <input
                    className="input"
                    required
                    placeholder="e.g. Backend PHP / MySQL"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid-2" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
                <div>
                  <label className="field-label">Difficulty</label>
                  <select
                    className="select"
                    value={form.difficulty}
                    onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
                <div>
                  <label className="field-label">Time Limit (mins)</label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    className="input"
                    value={form.time_limit_mins}
                    onChange={(e) => setForm({ ...form, time_limit_mins: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="field-label">Max Hints</label>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    className="input"
                    value={form.max_hints}
                    onChange={(e) => setForm({ ...form, max_hints: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div>
                <label className="field-label">Scenario Briefing</label>
                <textarea
                  className="textarea"
                  rows={2}
                  required
                  placeholder="Describe the incident the intern must debug to escape..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={{ margin: 0, fontSize: 14 }}>Stage Locks ({form.stages.length})</h4>
                <button type="button" className="btn btn-sm btn-cyan" onClick={addStage}>
                  <Plus size={13} /> Add Lock Stage
                </button>
              </div>

              {form.stages.map((st, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-elevated)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="badge badge-cyan">Lock #{idx + 1}</span>
                    {form.stages.length > 1 && (
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => removeStage(idx)}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <div className="form-grid-2">
                    <input
                      className="input"
                      required
                      placeholder="Stage Title (e.g. Fix Prepared Statement)"
                      value={st.stage_title}
                      onChange={(e) => updateStage(idx, 'stage_title', e.target.value)}
                    />
                    <div style={{ display: 'flex', gap: 8 }}>
                      <select
                        className="select"
                        value={st.puzzle_type}
                        onChange={(e) => updateStage(idx, 'puzzle_type', e.target.value)}
                      >
                        <option value="Bug Fix">Bug Fix</option>
                        <option value="Output Trace">Output Trace</option>
                        <option value="SQL Repair">SQL Repair</option>
                        <option value="Security Lock">Security Lock</option>
                      </select>
                      <input
                        type="number"
                        className="input"
                        style={{ width: 90 }}
                        value={st.points}
                        onChange={(e) => updateStage(idx, 'points', Number(e.target.value))}
                      />
                    </div>
                  </div>
                  <input
                    className="input"
                    required
                    placeholder="Question prompt for the intern"
                    value={st.prompt}
                    onChange={(e) => updateStage(idx, 'prompt', e.target.value)}
                  />
                  <textarea
                    className="textarea font-mono"
                    rows={2}
                    placeholder="Broken code snippet..."
                    value={st.broken_code}
                    onChange={(e) => updateStage(idx, 'broken_code', e.target.value)}
                  />
                  <div className="form-grid-2">
                    <input
                      className="input font-mono"
                      required
                      placeholder="Expected unlock answer"
                      value={st.expected_answer}
                      onChange={(e) => updateStage(idx, 'expected_answer', e.target.value)}
                    />
                    <input
                      className="input"
                      required
                      placeholder="Hint text"
                      value={st.hint_text}
                      onChange={(e) => updateStage(idx, 'hint_text', e.target.value)}
                    />
                  </div>
                </div>
              ))}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn" onClick={() => setShowCreate(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving to MySQL...' : 'Publish Escape Room'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
