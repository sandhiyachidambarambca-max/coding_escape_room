import React, { useEffect, useRef, useState } from 'react';
import {
  Lock,
  Unlock,
  KeyRound,
  Lightbulb,
  Timer,
  RotateCcw,
  Play,
  CheckCircle2,
  XCircle,
  Terminal,
  Trophy,
} from 'lucide-react';
import { crmApi } from '../api/client';
import {
  difficultyBadgeClass,
  formatDuration,
  statusBadgeClass,
} from '../utils/format';

export default function EscapeArenaView({
  interns,
  rooms,
  selectedAttemptId,
  onSelectAttempt,
  onRefreshAll,
}) {
  const [selectedInternId, setSelectedInternId] = useState('');
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [arenaData, setArenaData] = useState(null);
  const [answer, setAnswer] = useState('');
  const [hintBanner, setHintBanner] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);
  const [launchingMode, setLaunchingMode] = useState(null); // 'enter' | 'reset' | null
  const [submitting, setSubmitting] = useState(false);
  const [liveSeconds, setLiveSeconds] = useState(0);
  const skipNextLoadIdRef = useRef(null);

  useEffect(() => {
    if (!selectedInternId && interns.length > 0) {
      setSelectedInternId(String(interns[0].id));
    }
    if (!selectedRoomId && rooms.length > 0) {
      const active = rooms.find((r) => Number(r.is_active) === 1) || rooms[0];
      setSelectedRoomId(String(active.id));
    }
  }, [interns, rooms, selectedInternId, selectedRoomId]);

  const loadAttempt = async (attemptId) => {
    if (!attemptId) return;
    setLoading(true);
    setFeedback(null);
    setHintBanner('');
    try {
      const res = await crmApi.getAttemptState(attemptId);
      setArenaData(res);
      setLiveSeconds(Number(res.attempt?.elapsed_seconds) || 0);
      setSelectedInternId(String(res.attempt.intern_id));
      setSelectedRoomId(String(res.attempt.room_id));
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedAttemptId) {
      if (Number(skipNextLoadIdRef.current) === Number(selectedAttemptId)) {
        skipNextLoadIdRef.current = null;
        return;
      }
      loadAttempt(selectedAttemptId);
    }
  }, [selectedAttemptId]);

  // Live timer while attempt is In Progress
  useEffect(() => {
    if (!arenaData?.attempt || arenaData.attempt.status !== 'In Progress') {
      return undefined;
    }
    const timer = setInterval(() => {
      setLiveSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [arenaData?.attempt?.id, arenaData?.attempt?.status]);

  const handleLaunchSession = async (reset = false) => {
    const internId = Number(selectedInternId || arenaData?.attempt?.intern_id || interns[0]?.id || 0);
    const roomId = Number(selectedRoomId || arenaData?.attempt?.room_id || rooms[0]?.id || 0);
    if (!internId || !roomId) {
      setFeedback({ type: 'error', text: 'Select a student and a Boss Escape Room first.' });
      return;
    }
    setLoading(true);
    setLaunchingMode(reset ? 'reset' : 'enter');
    setFeedback(null);
    setHintBanner('');
    setAnswer('');
    try {
      const res = await crmApi.startAttempt({
        intern_id: internId,
        room_id: roomId,
        reset,
        status: 'In Progress',
      });
      skipNextLoadIdRef.current = res.attempt.id;
      setArenaData(res);
      setLiveSeconds(Number(res.attempt?.elapsed_seconds) || 0);
      setSelectedInternId(String(res.attempt.intern_id));
      setSelectedRoomId(String(res.attempt.room_id));
      onSelectAttempt(res.attempt.id);
      if (reset) {
        setFeedback({
          type: 'success',
          text: `Run reset! ${res.attempt.room_title} is ready at Stage 1.`,
        });
      }
      await onRefreshAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
      setLaunchingMode(null);
    }
  };

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();
    if (!arenaData?.attempt || !answer.trim() || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await crmApi.submitStage(arenaData.attempt.id, {
        answer: answer.trim(),
        elapsed_seconds: liveSeconds,
      });
      setFeedback({
        type: res.is_correct ? 'success' : 'error',
        text: res.message,
      });
      if (res.is_correct) {
        setAnswer('');
        setHintBanner('');
      }
      await loadAttempt(arenaData.attempt.id);
      onRefreshAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestHint = async () => {
    if (!arenaData?.attempt) return;
    try {
      const res = await crmApi.useHint(arenaData.attempt.id);
      setHintBanner(res.hint_text);
      await loadAttempt(arenaData.attempt.id);
      onRefreshAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const attempt = arenaData?.attempt;
  const stages = arenaData?.stages || [];
  const submissions = arenaData?.submissions || [];
  const currentStage =
    stages.find((st) => Number(st.stage_order) === Number(attempt?.current_stage)) ||
    stages[0];

  const timeLimitSecs = (Number(attempt?.time_limit_mins) || 25) * 60;
  const remainingSecs = Math.max(0, timeLimitSecs - liveSeconds);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Launcher Bar */}
      <div className="card">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            alignItems: 'flex-end',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, flex: 1 }}>
            <div style={{ minWidth: 220, flex: 1 }}>
              <label className="field-label">Select Internship Student</label>
              <select
                className="select"
                value={selectedInternId}
                onChange={(e) => setSelectedInternId(e.target.value)}
              >
                {interns.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.intern_code} — {i.full_name} ({i.track})
                  </option>
                ))}
              </select>
            </div>
            <div style={{ minWidth: 240, flex: 1.2 }}>
              <label className="field-label">Select Coding Escape Room</label>
              <select
                className="select"
                value={selectedRoomId}
                onChange={(e) => setSelectedRoomId(e.target.value)}
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.room_code}: {r.title} ({r.difficulty})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => handleLaunchSession(false)}
              disabled={loading || !selectedInternId || !selectedRoomId}
            >
              <Play size={15} /> {launchingMode === 'enter' ? 'Entering...' : 'Enter / Resume Room'}
            </button>
            <button
              type="button"
              className="btn btn-amber"
              onClick={() => handleLaunchSession(true)}
              disabled={loading || !selectedInternId || !selectedRoomId}
            >
              <RotateCcw size={15} /> {launchingMode === 'reset' ? 'Resetting...' : 'Reset Run'}
            </button>
          </div>
        </div>
      </div>

      {!attempt && feedback && (
        <div
          style={{
            padding: '11px 14px',
            borderRadius: 10,
            background:
              feedback.type === 'success'
                ? 'var(--accent-emerald-soft)'
                : 'var(--accent-rose-soft)',
            border:
              feedback.type === 'success'
                ? '1px solid rgba(16, 185, 129, 0.4)'
                : '1px solid rgba(244, 63, 94, 0.4)',
            color: feedback.type === 'success' ? '#6ee7b7' : '#fda4af',
            fontSize: 13,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          {feedback.type === 'success' ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {!attempt ? (
        <div className="card" style={{ textAlign: 'center', padding: '54px 24px' }}>
          <Terminal size={40} color="#22d3ee" style={{ marginBottom: 12 }} />
          <h3 style={{ fontSize: 18, marginBottom: 6 }}>
            Ready to Enter the Coding Escape Room
          </h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: 520, margin: '0 auto 18px' }}>
            Pick an intern and an escape room above, then click{' '}
            <strong>Enter / Resume Room</strong> to debug live puzzle locks, track hints, and
            log results directly into MySQL.
          </p>
        </div>
      ) : (
        <div className="arena-grid">
          {/* Left Rail: Room Meta & Stage Locks */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 10,
                }}
              >
                <span className="font-mono" style={{ fontSize: 12, color: '#22d3ee' }}>
                  {attempt.room_code}
                </span>
                <span className={difficultyBadgeClass(attempt.difficulty)}>
                  {attempt.difficulty}
                </span>
              </div>
              <h3 style={{ fontSize: 16, marginBottom: 6 }}>{attempt.room_title}</h3>
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: '0 0 14px' }}>
                {attempt.description}
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 10,
                  padding: 12,
                  borderRadius: 12,
                  background: 'var(--bg-elevated)',
                  marginBottom: 14,
                }}
              >
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Countdown</div>
                  <div
                    className="font-mono"
                    style={{
                      fontSize: 18,
                      fontWeight: 700,
                      color: remainingSecs < 180 ? '#fb7185' : '#22d3ee',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <Timer size={15} /> {formatDuration(remainingSecs)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Score</div>
                  <div className="font-mono" style={{ fontSize: 18, fontWeight: 700, color: '#34d399' }}>
                    {attempt.score} pts
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ color: 'var(--text-secondary)' }}>
                  Intern: <strong style={{ color: '#f1f5f9' }}>{attempt.intern_name}</strong>
                </span>
                <span className={statusBadgeClass(attempt.status)}>{attempt.status}</span>
              </div>
            </div>

            <div className="card">
              <div className="card-header" style={{ marginBottom: 12 }}>
                <h4 className="card-title">Room Security Locks</h4>
                <span className="font-mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  Hints {attempt.hints_used}/{attempt.max_hints}
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {stages.map((st) => {
                  const order = Number(st.stage_order);
                  const current = Number(attempt.current_stage);
                  const isUnlocked =
                    attempt.status === 'Escaped' || order < current;
                  const isCurrent =
                    attempt.status !== 'Escaped' && order === current;

                  return (
                    <div
                      key={st.id}
                      className={`stage-step ${
                        isUnlocked ? 'unlocked' : isCurrent ? 'current' : ''
                      }`}
                    >
                      {isUnlocked ? (
                        <Unlock size={16} color="#34d399" />
                      ) : (
                        <Lock size={16} color={isCurrent ? '#22d3ee' : '#64748b'} />
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{st.stage_title}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                          {st.puzzle_type} · {st.points} pts
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Main Terminal */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {attempt.status === 'Escaped' ? (
              <div
                className="card"
                style={{
                  borderColor: 'rgba(16, 185, 129, 0.45)',
                  background:
                    'linear-gradient(135deg, rgba(16, 185, 129, 0.14), rgba(17, 24, 39, 0.96))',
                  padding: 28,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 12 }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      background: 'rgba(16, 185, 129, 0.2)',
                      display: 'grid',
                      placeItems: 'center',
                      color: '#34d399',
                    }}
                  >
                    <Trophy size={26} />
                  </div>
                  <div>
                    <h2 style={{ fontSize: 22 }}>Room Escaped!</h2>
                    <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0', fontSize: 13.5 }}>
                      {attempt.intern_name} cracked all {stages.length} coding locks in{' '}
                      <span className="font-mono">{formatDuration(attempt.elapsed_seconds)}</span>{' '}
                      with <strong style={{ color: '#34d399' }}>{attempt.score} pts</strong>.
                    </p>
                  </div>
                </div>
                <button type="button" className="btn btn-amber" onClick={() => handleLaunchSession(true)} disabled={loading}>
                  <RotateCcw size={15} /> {launchingMode === 'reset' ? 'Resetting...' : 'Replay Escape Room'}
                </button>
              </div>
            ) : currentStage ? (
              <div className="card boss-chamber-active">
                <div className="card-header">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <span className="badge badge-cyan">
                        Stage {currentStage.stage_order} of {stages.length}
                      </span>
                      <span className="badge badge-violet">{currentStage.puzzle_type}</span>
                      <span className="badge badge-emerald">+{currentStage.points} pts</span>
                    </div>
                    <h3 style={{ fontSize: 18 }}>{currentStage.stage_title}</h3>
                  </div>

                  <button
                    className="btn btn-sm btn-amber"
                    onClick={handleRequestHint}
                    disabled={Number(attempt.hints_used) >= Number(attempt.max_hints)}
                  >
                    <Lightbulb size={14} /> Use Hint (-15 pts)
                  </button>
                </div>

                <p style={{ fontSize: 14, lineHeight: 1.6, color: '#e2e8f0', marginTop: 0 }}>
                  {currentStage.prompt}
                </p>

                <div className="code-terminal" style={{ marginBottom: 16 }}>
                  <div className="code-terminal-bar">
                    <span className="font-mono">
                      lock_{currentStage.stage_order}.{attempt.room_code.toLowerCase()}
                    </span>
                    <span>Inspect &amp; extract key</span>
                  </div>
                  <pre>{currentStage.broken_code}</pre>
                </div>

                {hintBanner && (
                  <div
                    style={{
                      padding: '11px 14px',
                      borderRadius: 10,
                      background: 'var(--accent-amber-soft)',
                      border: '1px solid rgba(245, 158, 11, 0.35)',
                      color: '#fde68a',
                      fontSize: 13,
                      marginBottom: 14,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <Lightbulb size={16} />
                    <span>
                      <strong>Hint:</strong> {hintBanner}
                    </span>
                  </div>
                )}

                {feedback && (
                  <div
                    style={{
                      padding: '11px 14px',
                      borderRadius: 10,
                      background:
                        feedback.type === 'success'
                          ? 'var(--accent-emerald-soft)'
                          : 'var(--accent-rose-soft)',
                      border:
                        feedback.type === 'success'
                          ? '1px solid rgba(16, 185, 129, 0.4)'
                          : '1px solid rgba(244, 63, 94, 0.4)',
                      color: feedback.type === 'success' ? '#6ee7b7' : '#fda4af',
                      fontSize: 13,
                      marginBottom: 14,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    {feedback.type === 'success' ? (
                      <CheckCircle2 size={16} />
                    ) : (
                      <XCircle size={16} />
                    )}
                    <span>{feedback.text}</span>
                  </div>
                )}

                <form
                  onSubmit={handleSubmitAnswer}
                  style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}
                >
                  <input
                    className="input font-mono"
                    style={{ flex: 1, minWidth: 220 }}
                    placeholder="Enter exact fix / keyword / output key..."
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    disabled={submitting || attempt.status === 'Locked Out'}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={submitting || !answer.trim() || attempt.status === 'Locked Out'}
                  >
                    <KeyRound size={15} /> {submitting ? 'Verifying...' : 'Crack Lock'}
                  </button>
                </form>
              </div>
            ) : null}

            {/* Submission Log */}
            <div className="card">
              <div className="card-header" style={{ marginBottom: 10 }}>
                <h4 className="card-title">Stage Verification Audit Log</h4>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  Saved in MySQL (`attempt_submissions`)
                </span>
              </div>
              {submissions.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: 0 }}>
                  No lock submissions recorded yet for this attempt.
                </p>
              ) : (
                <div className="table-wrap">
                  <table className="crm-table">
                    <thead>
                      <tr>
                        <th>Stage</th>
                        <th>Submitted Key</th>
                        <th>Result</th>
                        <th>Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {submissions.map((sub) => (
                        <tr key={sub.id}>
                          <td>
                            #{sub.stage_order} · {sub.stage_title}
                          </td>
                          <td className="font-mono">{sub.submitted_answer}</td>
                          <td>
                            {Number(sub.is_correct) === 1 ? (
                              <span className="badge badge-emerald">Unlocked</span>
                            ) : (
                              <span className="badge badge-rose">Rejected</span>
                            )}
                          </td>
                          <td className="font-mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {sub.submitted_at}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
