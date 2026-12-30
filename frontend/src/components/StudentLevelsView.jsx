import React, { useEffect, useState } from 'react';
import {
  Lock,
  Unlock,
  CheckCircle2,
  Play,
  Lightbulb,
  Trophy,
  Gift,
  KeyRound,
  RotateCcw,
  ShieldCheck,
  XCircle,
  ArrowRight,
  ArrowLeft,
  Crown,
  Zap,
  Timer,
  Flame,
  Gamepad2,
  Eye,
  Terminal,
  StickyNote,
  FileText,
  Search,
  DoorOpen,
} from 'lucide-react';
import { crmApi } from '../api/client';
import { formatDuration, getInitials } from '../utils/format';

const ZONES = [
  { id: 'z1', name: 'Zone 1 · Citadel', range: '1–25', min: 1, max: 25 },
  { id: 'z2', name: 'Zone 2 · Neon Grid', range: '26–50', min: 26, max: 50 },
  { id: 'z3', name: 'Zone 3 · SQL Vault', range: '51–75', min: 51, max: 75 },
  { id: 'z4', name: 'Zone 4 · Boss Spire', range: '76–100', min: 76, max: 100 },
  { id: 'all', name: 'All Worlds', range: '1–100', min: 1, max: 100 },
];

export default function StudentLevelsView({
  enrollments,
  activeIntern = null,
  selectedEnrollmentId,
  launchLevelTarget,
  onClearLaunchTarget,
  onSelectEnrollment,
  onNavigate,
  onRefreshAll,
  isAdminMode = false,
}) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [zoneId, setZoneId] = useState('z1');

  // 'map' = 100-level cards screen, 'game' = inside a clicked level's game
  const [viewMode, setViewMode] = useState('map');
  const [playingLevelNum, setPlayingLevelNum] = useState(null);
  const [clearedResult, setClearedResult] = useState(null);

  const [answer, setAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [levelSeconds, setLevelSeconds] = useState(0);
  const [searchedObjects, setSearchedObjects] = useState({
    terminal: true,
    sticky: false,
    log: false,
    cabinet: false,
  });

  const resetRoomSearch = () =>
    setSearchedObjects({ terminal: true, sticky: false, log: false, cabinet: false });

  const activeId = selectedEnrollmentId || (enrollments[0]?.id ?? null);

  const zoneForLevel = (lvlNum) => {
    if (lvlNum <= 25) return 'z1';
    if (lvlNum <= 50) return 'z2';
    if (lvlNum <= 75) return 'z3';
    return 'z4';
  };

  const loadDetail = async (id, autoSelectZone = true) => {
    if (!id) return null;
    setLoading(true);
    try {
      const res = await crmApi.getEnrollmentDetail(id);
      setDetail(res);
      if (autoSelectZone && res?.enrollment) {
        const curr = Number(res.enrollment.current_level) || 1;
        setZoneId(zoneForLevel(curr));
      }
      return res;
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeId) {
      setFeedback(null);
      setAnswer('');
      setShowHint(false);
      setClearedResult(null);
      loadDetail(activeId, true);
    }
  }, [activeId]);

  // Handle direct level launch from Overview cards (Student Play only; Admin opens Monitor Map)
  useEffect(() => {
    if (
      !isAdminMode &&
      launchLevelTarget &&
      Number(launchLevelTarget.enrollmentId) === Number(activeId) &&
      launchLevelTarget.levelNumber
    ) {
      setPlayingLevelNum(Number(launchLevelTarget.levelNumber));
      setViewMode('game');
      setClearedResult(null);
      setFeedback(null);
      setAnswer('');
      setShowHint(false);
      setLevelSeconds(0);
      resetRoomSearch();
      if (onClearLaunchTarget) onClearLaunchTarget();
    }
  }, [isAdminMode, launchLevelTarget, activeId, onClearLaunchTarget]);

  // Live level timer while Student is playing an active uncompleted level
  useEffect(() => {
    if (isAdminMode || viewMode !== 'game' || clearedResult) return undefined;
    const t = setInterval(() => setLevelSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [isAdminMode, viewMode, playingLevelNum, clearedResult]);

  const enterLevelGame = (lvl) => {
    if (!isAdminMode && !lvl.is_unlocked && !lvl.is_completed) {
      setFeedback({
        type: 'error',
        text: `Level ${lvl.level_number} is locked! Complete Level ${detail?.enrollment?.current_level || 1} first to unlock it.`,
      });
      return;
    }
    setPlayingLevelNum(lvl.level_number);
    setViewMode('game');
    setClearedResult(null);
    setFeedback(null);
    setAnswer('');
    setShowHint(false);
    setLevelSeconds(0);
    resetRoomSearch();
  };

  const handleCompleteLevel = async (e) => {
    if (e) e.preventDefault();
    if (isAdminMode) return;
    if (!detail?.enrollment || !playingLevelNum || submitting) return;
    if (!answer.trim()) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await crmApi.completeClassLevel(detail.enrollment.id, {
        level_number: playingLevelNum,
        answer: answer.trim(),
        admin_override: false,
      });

      if (!res.is_correct) {
        setFeedback({ type: 'error', text: res.message });
        return;
      }

      const clearedLvlObj = (detail.levels || []).find(
        (l) => Number(l.level_number) === Number(playingLevelNum)
      );

      setClearedResult({
        clearedLevel: playingLevelNum,
        earnedXp: Number(clearedLvlObj?.points) || 50,
        nextLevel: Number(res.unlocked_level) || playingLevelNum,
        completedAll: Boolean(res.completed_all),
        reward: res.reward || null,
        message: res.message,
        timeTaken: levelSeconds,
      });

      setAnswer('');
      setShowHint(false);
      await loadDetail(detail.enrollment.id, false);
      await onRefreshAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlayNextLevel = (nextNum) => {
    setPlayingLevelNum(nextNum);
    setClearedResult(null);
    setFeedback(null);
    resetRoomSearch();
    setAnswer('');
    setShowHint(false);
    setLevelSeconds(0);
    setZoneId(zoneForLevel(nextNum));
  };

  const handleResetTrack = async () => {
    const targetId = detail?.enrollment?.id || activeId;
    if (!targetId || resetting) return;
    setResetting(true);
    setConfirmReset(false);
    setFeedback(null);
    try {
      const res = await crmApi.resetEnrollment(targetId);
      setDetail(res);
      setViewMode('map');
      setZoneId('z1');
      setPlayingLevelNum(1);
      setClearedResult(null);
      setAnswer('');
      setShowHint(false);
      setLevelSeconds(0);
      setFeedback({
        type: 'success',
        text: 'Progress reset to Level 1! Level 1 card is now open to play.',
      });
      await onRefreshAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setResetting(false);
    }
  };

  const enrollment = detail?.enrollment;
  const levels = detail?.levels || [];
  const reward = detail?.reward;

  const totalLevels = Number(enrollment?.total_levels) || 100;
  const completedCount = Number(enrollment?.completed_levels) || 0;
  const currentLevel = Number(enrollment?.current_level) || 1;
  const pct = Math.round((completedCount / Math.max(1, totalLevels)) * 100);
  const isAllCompleted = enrollment?.status === 'Completed';

  const activeZone = ZONES.find((z) => z.id === zoneId) || ZONES[0];
  const visibleLevels = levels.filter(
    (l) => l.level_number >= activeZone.min && l.level_number <= activeZone.max
  );

  const activeLevel =
    levels.find((l) => Number(l.level_number) === Number(playingLevelNum)) ||
    levels.find((l) => l.is_current) ||
    levels[0];

  if (enrollments.length === 0) {
    const domStatus = activeIntern?.domain_status || 'not_selected';
    const reqDom = activeIntern?.requested_domain || '';
    return (
      <div className="card" style={{ textAlign: 'center', padding: 48 }}>
        <Gamepad2 size={38} color="#d946ef" style={{ marginBottom: 10 }} />
        <h3 style={{ fontSize: 18, marginBottom: 8 }}>
          {!isAdminMode && domStatus === 'pending'
            ? `Waiting for Admin Approval (${reqDom})`
            : 'Choose Your Domain to Unlock 100 Coding Levels'}
        </h3>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 16, maxWidth: 520, marginInline: 'auto' }}>
          {isAdminMode
            ? 'Your 100-level quest campaign will appear here once enrolled.'
            : domStatus === 'pending'
            ? `You requested the "${reqDom}" domain. Once Admin accepts it in Manage Students / Admin Monitor, your 100 domain-specific questions will unlock here automatically!`
            : 'Select your preferred course (Java, MERN Stack, Data Science, AI, React.js, Python, Machine Learning, DevOps, or Web Development) in the Domain tab.'}
        </p>
        {isAdminMode ? (
          <button className="btn btn-primary" onClick={() => onNavigate('classes')}>
            Go to Admin Classes
          </button>
        ) : (
          <button className="btn btn-primary" onClick={() => onNavigate('domain')}>
            Open Domain Selector <ArrowRight size={15} />
          </button>
        )}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {isAdminMode && (
        <div
          className="card"
          style={{
            padding: '11px 16px',
            borderColor: 'rgba(245, 158, 11, 0.45)',
            background: 'rgba(245, 158, 11, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#fde68a' }}>
            <Eye size={16} color="#fbbf24" />
            <span>
              <strong>Admin Monitor Mode (View Only):</strong> Track student progress and inspect level questions here. Only Students can play and submit answers.
            </span>
          </span>
          <button
            type="button"
            className="btn btn-sm btn-amber"
            onClick={() => onNavigate('monitor')}
          >
            <ArrowLeft size={13} /> Back to Admin Monitor
          </button>
        </div>
      )}

      {/* Player & Class Selector Bar */}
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
          <div style={{ flex: 1, minWidth: 280 }}>
            {(() => {
              const studentEnrollments =
                !isAdminMode && enrollment
                  ? enrollments.filter((e) => Number(e.intern_id) === Number(enrollment.intern_id))
                  : enrollments;
              if (!isAdminMode && enrollment && studentEnrollments.length <= 1) {
                return (
                  <div>
                    <div className="field-label" style={{ marginBottom: 4 }}>
                      My 100-Level Internship Track
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#f8fafc' }}>
                      {enrollment.intern_code} — {enrollment.intern_name} ·{' '}
                      <span style={{ color: '#22d3ee' }}>{enrollment.class_title}</span>
                    </div>
                  </div>
                );
              }
              return (
                <>
                  <label className="field-label">
                    {isAdminMode
                      ? 'Select Student & 100-Level Game Track'
                      : 'My Enrolled 100-Level Track'}
                  </label>
                  <select
                    className="select"
                    value={activeId || ''}
                    onChange={(e) => {
                      setViewMode('map');
                      setPlayingLevelNum(null);
                      setConfirmReset(false);
                      onSelectEnrollment(Number(e.target.value));
                    }}
                  >
                    {studentEnrollments.map((enr) => (
                      <option key={enr.id} value={enr.id}>
                        {enr.intern_code} — {enr.intern_name} | {enr.class_title} (
                        {enr.completed_levels}/{enr.total_levels} Levels)
                      </option>
                    ))}
                  </select>
                </>
              );
            })()}
          </div>

          {enrollment && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              {viewMode === 'game' ? (
                <button
                  type="button"
                  className="btn btn-sm btn-cyan"
                  onClick={() => {
                    setViewMode('map');
                    setClearedResult(null);
                    setFeedback(null);
                  }}
                >
                  <ArrowLeft size={14} /> Back to 100-Level Cards
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => {
                    const target = levels.find((l) => Number(l.level_number) === currentLevel);
                    if (target) enterLevelGame(target);
                  }}
                >
                  {isAdminMode ? <Eye size={14} /> : <Play size={14} />}{' '}
                  {isAdminMode
                    ? `Inspect Level ${currentLevel}`
                    : isAllCompleted
                    ? 'Inspect Level 100'
                    : `Play Level ${currentLevel}`}
                </button>
              )}

              {!isAdminMode && (
                !confirmReset ? (
                  <button
                    type="button"
                    className="btn btn-sm btn-amber"
                    onClick={() => setConfirmReset(true)}
                    disabled={resetting}
                  >
                    <RotateCcw size={13} /> {resetting ? 'Resetting...' : 'Reset to Level 1'}
                  </button>
                ) : (
                  <div style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={handleResetTrack}
                      disabled={resetting}
                    >
                      <RotateCcw size={13} /> {resetting ? 'Resetting...' : 'Confirm Reset?'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setConfirmReset(false)}
                      disabled={resetting}
                    >
                      Cancel
                    </button>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      </div>

      {/* Player Game HUD */}
      {enrollment && (
        <div className="game-hud-bar">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                className="player-avatar-frame"
                style={{
                  width: 46,
                  height: 46,
                  fontSize: 15,
                  borderRadius: 13,
                  background: 'linear-gradient(135deg, #8b5cf6, #d946ef)',
                }}
              >
                {getInitials(enrollment.intern_name)}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, fontSize: 16 }}>{enrollment.intern_name}</span>
                  <span className="badge badge-cyan font-mono">{enrollment.class_code}</span>
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {enrollment.class_title} · Reward Target:{' '}
                  <strong style={{ color: '#f0abfc' }}>{enrollment.reward_value}</strong>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <div
                style={{
                  padding: '8px 14px',
                  borderRadius: 12,
                  background: 'rgba(12, 14, 28, 0.85)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Total XP
                </div>
                <div className="font-mono" style={{ fontSize: 16, fontWeight: 700, color: '#f0abfc', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Zap size={15} /> {enrollment.total_score} XP
                </div>
              </div>

              <div
                style={{
                  padding: '8px 14px',
                  borderRadius: 12,
                  background: 'rgba(12, 14, 28, 0.85)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Stage Progress
                </div>
                <div className="font-mono" style={{ fontSize: 16, fontWeight: 700, color: '#22d3ee' }}>
                  {completedCount} / {totalLevels}
                </div>
              </div>

              <span className={`badge ${isAllCompleted ? 'badge-emerald' : 'badge-amber'}`}>
                {isAllCompleted ? '100/100 Cleared!' : `Open: Level ${currentLevel}`}
              </span>
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
              <span style={{ color: 'var(--text-secondary)' }}>
                Quest Completion ({completedCount} of {totalLevels} level cards cleared)
              </span>
              <span className="font-mono" style={{ color: '#f0abfc', fontWeight: 700 }}>
                {pct}%
              </span>
            </div>
            <div className="xp-progress-track">
              <div className="xp-progress-fill" style={{ width: `${Math.max(1.5, pct)}%` }} />
            </div>
          </div>
        </div>
      )}

      {/* Company Reward Celebration Banner when 100/100 Completed */}
      {isAllCompleted && reward && (
        <div className="reward-banner">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 14,
                  background: 'rgba(245, 158, 11, 0.22)',
                  color: '#fbbf24',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Trophy size={28} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span className="badge badge-emerald">100 / 100 Final Boss Cleared!</span>
                  <span className="badge badge-amber font-mono">{reward.reward_code}</span>
                </div>
                <h3 style={{ fontSize: 19 }}>
                  Company Reward Unlocked: {reward.reward_title}
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: '#e2e8f0' }}>
                  Issued by <strong>{reward.company_name}</strong> · Package:{' '}
                  <strong>{reward.reward_value}</strong> · Status:{' '}
                  <strong style={{ color: '#fbbf24' }}>{reward.status}</strong>
                </p>
              </div>
            </div>

            <button className="btn btn-amber" onClick={() => onNavigate('rewards')}>
              View in Company Rewards Hub <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Feedback Banner on Map Screen (e.g. when clicking a locked card) */}
      {viewMode === 'map' && feedback && (
        <div
          style={{
            padding: '11px 14px',
            borderRadius: 12,
            background:
              feedback.type === 'success' ? 'var(--accent-emerald-soft)' : 'var(--accent-rose-soft)',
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

      {/* MODE 1: 100-LEVEL GAMING CARDS MAP */}
      {enrollment && viewMode === 'map' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card-header" style={{ marginBottom: 0, flexWrap: 'wrap' }}>
            <div>
              <h3 className="card-title" style={{ fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Gamepad2 size={18} color="#22d3ee" /> 100-Level Arena Map
              </h3>
              <p className="card-subtitle">
                {isAdminMode
                  ? 'Monitoring view: click any level card to inspect its question, status, and student submission.'
                  : 'Click an open level card to enter its game arena. Clear it to unlock the next level card!'}
              </p>
            </div>
            {loading && <span className="badge badge-slate">Syncing...</span>}
          </div>

          {/* Zone Selector Tabs */}
          <div className="game-zone-tabs">
            {ZONES.map((z) => {
              const zoneLvls = levels.filter(
                (l) => l.level_number >= z.min && l.level_number <= z.max
              );
              const zoneDone = zoneLvls.filter((l) => l.is_completed).length;
              const isActive = zoneId === z.id;
              return (
                <button
                  key={z.id}
                  type="button"
                  className={`game-zone-tab ${isActive ? 'active' : ''}`}
                  onClick={() => setZoneId(z.id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: 12.5 }}>{z.name}</span>
                    <span className="font-mono" style={{ fontSize: 11, color: '#22d3ee' }}>
                      L{z.range}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: isActive ? '#cbd5e1' : 'var(--text-muted)' }}>
                    {zoneDone} / {zoneLvls.length} cleared
                  </div>
                </button>
              );
            })}
          </div>

          {/* Level Cards Grid */}
          <div className="game-cards-grid">
            {visibleLevels.map((lvl, idx) => {
              const isBoss = lvl.level_number % 25 === 0;
              const isOpen = lvl.is_current && !lvl.is_completed;
              const stateClass = lvl.is_completed
                ? 'completed'
                : isOpen
                ? 'open'
                : 'locked';

              const shortTitle = lvl.title.replace(/^Level\s+\d+:\s*/i, '');

              return (
                <button
                  key={lvl.id}
                  type="button"
                  className={`game-level-card ${stateClass} ${isBoss ? 'boss' : ''}`}
                  style={{ animationDelay: `${Math.min(idx, 20) * 28}ms` }}
                  onClick={() => enterLevelGame(lvl)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                    <span
                      className="font-mono"
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: lvl.is_completed
                          ? '#34d399'
                          : isOpen
                          ? '#22d3ee'
                          : '#64748b',
                      }}
                    >
                      LVL {String(lvl.level_number).padStart(2, '0')}
                    </span>

                    {isBoss ? (
                      <span className="badge badge-amber" style={{ padding: '2px 7px', fontSize: 10 }}>
                        <Crown size={11} /> {lvl.level_number === 100 ? 'FINAL BOSS' : 'BOSS'}
                      </span>
                    ) : lvl.is_completed ? (
                      <CheckCircle2 size={16} color="#34d399" />
                    ) : isOpen ? (
                      <Unlock size={16} color="#22d3ee" />
                    ) : (
                      <Lock size={15} color="#64748b" />
                    )}
                  </div>

                  <div style={{ fontWeight: 700, fontSize: 13.5, lineHeight: 1.3 }}>
                    {shortTitle}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 6 }}>
                    <span className="badge badge-violet" style={{ fontSize: 10.5, padding: '2px 8px' }}>
                      {lvl.challenge_type}
                    </span>
                    <span className="font-mono" style={{ fontSize: 11.5, fontWeight: 700, color: '#fbbf24' }}>
                      +{lvl.points} XP
                    </span>
                  </div>

                  <div
                    style={{
                      marginTop: 4,
                      paddingTop: 7,
                      borderTop: '1px solid rgba(148, 163, 184, 0.12)',
                      fontSize: 11.5,
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      color: lvl.is_completed
                        ? '#34d399'
                        : isOpen
                        ? '#67e8f9'
                        : 'var(--text-muted)',
                    }}
                  >
                    <span>
                      {lvl.is_completed
                        ? 'Cleared · Inspect'
                        : isOpen
                        ? isAdminMode
                          ? 'Open · Awaiting Student'
                          : 'Play Level'
                        : `Unlock after L${lvl.level_number - 1}`}
                    </span>
                    {!lvl.is_completed && isOpen && !isAdminMode && <Play size={13} />}
                    {isAdminMode && <Eye size={13} />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* MODE 2: INSIDE CLICKED LEVEL'S GAME ARENA */}
      {enrollment && viewMode === 'game' && activeLevel && (
        <div className="game-arena-shell">
          {/* Arena Top Bar */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
              paddingBottom: 14,
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setViewMode('map');
                  setClearedResult(null);
                  setFeedback(null);
                }}
              >
                <ArrowLeft size={14} /> 100-Level Map
              </button>
              <span className="badge badge-cyan font-mono">
                STAGE {activeLevel.level_number} / {totalLevels}
              </span>
              <span className="badge badge-violet">{activeLevel.challenge_type}</span>
              <span className="badge badge-amber font-mono">+{activeLevel.points} XP Bounty</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {isAdminMode ? (
                <span className="badge badge-amber font-mono">
                  <Eye size={13} /> ADMIN MONITOR (READ-ONLY)
                </span>
              ) : (
                <span
                  className="font-mono"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 13.5,
                    color: '#22d3ee',
                    padding: '5px 11px',
                    borderRadius: 9,
                    background: 'rgba(6, 182, 212, 0.12)',
                    border: '1px solid rgba(6, 182, 212, 0.3)',
                  }}
                >
                  <Timer size={14} /> {formatDuration(levelSeconds)}
                </span>
              )}
              <span
                className="font-mono"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 13.5,
                  color: '#fbbf24',
                }}
              >
                <Flame size={15} /> {completedCount} Streak
              </span>
            </div>
          </div>

          {/* Victory Panel Right After Clearing This Level */}
          {clearedResult ? (
            <div className="game-victory-panel">
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                <div
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 14,
                    background: 'rgba(16, 185, 129, 0.22)',
                    color: '#34d399',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <Trophy size={28} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                    <span className="badge badge-emerald">
                      Level {clearedResult.clearedLevel} Cleared!
                    </span>
                    <span className="badge badge-amber font-mono">
                      +{clearedResult.earnedXp} XP Earned
                    </span>
                    <span className="badge badge-cyan font-mono">
                      Time: {formatDuration(clearedResult.timeTaken)}
                    </span>
                  </div>
                  <h2 style={{ fontSize: 21, margin: 0 }}>
                    {clearedResult.completedAll
                      ? 'All 100 Levels Completed — Company Reward Unlocked!'
                      : `Level ${clearedResult.nextLevel} Card Is Now Unlocked!`}
                  </h2>
                  <p style={{ margin: '4px 0 0', color: '#e2e8f0', fontSize: 13.5 }}>
                    {clearedResult.message}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {!clearedResult.completedAll ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handlePlayNextLevel(clearedResult.nextLevel)}
                  >
                    <Play size={15} /> Enter Level {clearedResult.nextLevel} Game <ArrowRight size={15} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-amber"
                    onClick={() => onNavigate('rewards')}
                  >
                    <Gift size={15} /> Claim in Company Rewards Hub <ArrowRight size={15} />
                  </button>
                )}

                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setViewMode('map');
                    setClearedResult(null);
                  }}
                >
                  <ArrowLeft size={14} /> Back to 100-Level Cards
                </button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
                  {activeLevel.tier_name}
                </div>
                <h2 style={{ fontSize: 22, margin: '0 0 8px' }}>{activeLevel.title}</h2>
                <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: '#e2e8f0' }}>
                  {activeLevel.prompt}
                </p>
              </div>

              <div className="code-terminal">
                <div className="code-terminal-bar">
                  <span className="font-mono">
                    mission_level_{activeLevel.level_number}.{enrollment.class_code.toLowerCase()}
                  </span>
                  <span>
                    {activeLevel.is_completed
                      ? 'Mission Cleared'
                      : `Solve to unlock Level ${Math.min(totalLevels, activeLevel.level_number + 1)}`}
                  </span>
                </div>
                <pre>{activeLevel.code_snippet}</pre>
              </div>

              {activeLevel.is_completed ? (
                <div
                  style={{
                    padding: 16,
                    borderRadius: 12,
                    background: 'var(--accent-emerald-soft)',
                    border: '1px solid rgba(16, 185, 129, 0.38)',
                    color: '#6ee7b7',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14 }}>
                      <CheckCircle2 size={17} /> Level {activeLevel.level_number} Cleared!
                    </div>
                    <div style={{ fontSize: 13, marginTop: 4 }}>
                      Answer Key: <code className="font-mono">{activeLevel.submitted_answer}</code> (+
                      {activeLevel.points_earned} XP · Verified by {activeLevel.verified_by})
                    </div>
                  </div>
                  {!isAllCompleted && activeLevel.level_number < currentLevel && (
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => handlePlayNextLevel(currentLevel)}
                    >
                      Go to Open Level {currentLevel} <ArrowRight size={14} />
                    </button>
                  )}
                </div>
              ) : isAdminMode ? (
                <div
                  style={{
                    padding: 16,
                    borderRadius: 12,
                    background: 'rgba(245, 158, 11, 0.1)',
                    border: '1px solid rgba(245, 158, 11, 0.38)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 14, color: '#fbbf24' }}>
                      <Eye size={16} /> Admin Monitor · View Only
                    </span>
                    <span className={`badge ${activeLevel.is_current ? 'badge-cyan' : 'badge-slate'}`}>
                      {activeLevel.is_current
                        ? `Unlocked for ${enrollment.intern_name} (Waiting for Submission)`
                        : `Locked until Level ${activeLevel.level_number - 1} is completed`}
                    </span>
                  </div>
                  {activeLevel.hint_text && (
                    <div style={{ fontSize: 12.5, color: '#fde68a' }}>
                      <strong>Configured Hint:</strong> {activeLevel.hint_text}
                    </div>
                  )}
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    Admin cannot play or submit answers for students. Use <strong>Levels &amp; Questions</strong> to edit this challenge.
                  </div>
                </div>
              ) : (
                <>
                  {/* ESCAPE ROOM INTERACTIVE CHAMBER */}
                  <div className="escape-room-banner">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span className="badge badge-rose font-mono">
                        <DoorOpen size={13} /> EXIT DOOR LOCKED
                      </span>
                      <strong style={{ fontSize: 13.5, color: '#f8fafc' }}>
                        {activeLevel.room_clues?.chamber_name || `Escape Chamber · Level ${activeLevel.level_number}`}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="badge badge-cyan font-mono">
                        <Search size={12} /> Room Clues Searched:{' '}
                        {Object.values(searchedObjects).filter(Boolean).length} / 4
                      </span>
                      <button
                        type="button"
                        className="btn btn-sm btn-amber"
                        onClick={() => setShowHint((h) => !h)}
                      >
                        <Lightbulb size={13} /> {showHint ? 'Hide Clue Hint' : 'Extra Hint'}
                      </button>
                    </div>
                  </div>

                  {showHint && activeLevel.hint_text && (
                    <div
                      style={{
                        padding: '11px 14px',
                        borderRadius: 10,
                        background: 'var(--accent-amber-soft)',
                        border: '1px solid rgba(245, 158, 11, 0.35)',
                        color: '#fde68a',
                        fontSize: 13,
                      }}
                    >
                      <strong>Room Blueprint Clue:</strong> {activeLevel.hint_text}
                    </div>
                  )}

                  {/* 3 Hidden Interactive Room Objects inside the Chamber */}
                  <div className="escape-room-grid">
                    {/* Object 2: Desk Sticky Note */}
                    <div
                      className={`room-object-card ${searchedObjects.sticky ? 'searched' : ''}`}
                      onClick={() => setSearchedObjects((p) => ({ ...p, sticky: true }))}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) =>
                        e.key === 'Enter' && setSearchedObjects((p) => ({ ...p, sticky: true }))
                      }
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 13.5, color: '#fde047' }}>
                          <StickyNote size={16} /> Desk Sticky Note
                        </span>
                        <span className={`badge ${searchedObjects.sticky ? 'badge-emerald' : 'badge-amber'}`} style={{ fontSize: 10 }}>
                          {searchedObjects.sticky ? 'Searched ✓' : 'Click to Inspect'}
                        </span>
                      </div>
                      {searchedObjects.sticky ? (
                        <div style={{ fontSize: 12.5, color: '#fef08a', lineHeight: 1.55, background: 'rgba(250, 204, 21, 0.08)', padding: '9px 11px', borderRadius: 9, border: '1px dashed rgba(250, 204, 21, 0.35)' }}>
                          {activeLevel.room_clues?.sticky_note ||
                            `Check the broken syntax in Level ${activeLevel.level_number} console.`}
                        </div>
                      ) : (
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          A yellow sticky note is tucked under the keyboard on the desk. Click to inspect it for possible lock keys.
                        </div>
                      )}
                    </div>

                    {/* Object 3: Server Debug Log */}
                    <div
                      className={`room-object-card ${searchedObjects.log ? 'searched' : ''}`}
                      onClick={() => setSearchedObjects((p) => ({ ...p, log: true }))}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) =>
                        e.key === 'Enter' && setSearchedObjects((p) => ({ ...p, log: true }))
                      }
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 13.5, color: '#22d3ee' }}>
                          <FileText size={16} /> Server Rack Log
                        </span>
                        <span className={`badge ${searchedObjects.log ? 'badge-emerald' : 'badge-cyan'}`} style={{ fontSize: 10 }}>
                          {searchedObjects.log ? 'Searched ✓' : 'Click to Inspect'}
                        </span>
                      </div>
                      {searchedObjects.log ? (
                        <div className="font-mono" style={{ fontSize: 11.5, color: '#a5f3fc', lineHeight: 1.55, background: 'rgba(34, 211, 238, 0.08)', padding: '9px 11px', borderRadius: 9, border: '1px solid rgba(34, 211, 238, 0.25)' }}>
                          {activeLevel.room_clues?.server_log ||
                            `[TRACE] Hint: ${activeLevel.hint_text || 'Verify code output.'}`}
                        </div>
                      ) : (
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          A blinking server monitor shows recent error logs. Click to read the engineer&apos;s trace clue.
                        </div>
                      )}
                    </div>

                    {/* Object 4: Keycard Cabinet (Hidden Tokens inside the Room) */}
                    <div
                      className={`room-object-card ${searchedObjects.cabinet ? 'searched' : ''}`}
                      style={{ gridColumn: '1 / -1' }}
                      onClick={() => setSearchedObjects((p) => ({ ...p, cabinet: true }))}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) =>
                        e.key === 'Enter' && setSearchedObjects((p) => ({ ...p, cabinet: true }))
                      }
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 13.5, color: '#f0abfc' }}>
                          <Terminal size={16} /> Security Keycard Cabinet (Inside Room)
                        </span>
                        <span className={`badge ${searchedObjects.cabinet ? 'badge-emerald' : 'badge-violet'}`} style={{ fontSize: 10 }}>
                          {searchedObjects.cabinet ? 'Cabinet Open · Click a Keycard to Fill Lock' : 'Click to Open Cabinet'}
                        </span>
                      </div>
                      {searchedObjects.cabinet ? (
                        <div className="room-keycard-grid" onClick={(e) => e.stopPropagation()}>
                          {(activeLevel.room_clues?.keycards || []).map((kc) => {
                            const isPicked = answer === kc.token;
                            return (
                              <button
                                key={kc.slot}
                                type="button"
                                className={`room-keycard-btn ${isPicked ? 'selected' : ''}`}
                                onClick={() => {
                                  setAnswer(kc.token);
                                  setFeedback(null);
                                }}
                              >
                                <span style={{ fontSize: 10.5, color: 'var(--text-muted)', display: 'block' }}>
                                  {kc.slot}
                                </span>
                                <strong className="font-mono" style={{ fontSize: 14, color: isPicked ? '#34d399' : '#f8fafc' }}>
                                  {kc.token}
                                </strong>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          4 coded keycards are hidden inside this security cabinet. Open it, pick the keycard that solves the Code Terminal question, and fill it into the Exit Door Lock below!
                        </div>
                      )}
                    </div>
                  </div>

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

                  {/* EXIT DOOR LOCK INPUT */}
                  <form
                    onSubmit={(e) => handleCompleteLevel(e)}
                    style={{
                      display: 'flex',
                      gap: 10,
                      flexWrap: 'wrap',
                      padding: 14,
                      borderRadius: 13,
                      background: 'rgba(124, 58, 237, 0.14)',
                      border: '1px solid rgba(217, 70, 239, 0.4)',
                    }}
                  >
                    <input
                      className="input font-mono"
                      style={{ flex: 1, minWidth: 220 }}
                      placeholder={`Pick from Keycard Cabinet or type answer for Level ${activeLevel.level_number}...`}
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      disabled={submitting}
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={submitting || !answer.trim()}
                    >
                      <KeyRound size={15} />{' '}
                      {submitting
                        ? 'Checking Door Lock...'
                        : activeLevel.level_number === totalLevels
                        ? 'Unlock Final Door & Claim Company Reward'
                        : `Unlock Door & Escape to Level ${activeLevel.level_number + 1}`}
                    </button>
                  </form>
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
