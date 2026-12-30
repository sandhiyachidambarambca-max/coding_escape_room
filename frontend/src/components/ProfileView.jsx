import React, { useEffect, useState } from 'react';
import {
  User,
  Mail,
  GraduationCap,
  ShieldCheck,
  Award,
  Medal,
  Zap,
  CheckCircle2,
  Play,
  Crown,
  Sparkles,
  Palette,
  Swords,
} from 'lucide-react';
import { crmApi } from '../api/client';
import { getInitials } from '../utils/format';

const AVATAR_GRADIENTS = [
  { label: 'Violet Pulse', value: '#8b5cf6' },
  { label: 'Neon Magenta', value: '#d946ef' },
  { label: 'Cyber Cyan', value: '#06b6d4' },
  { label: 'Emerald Core', value: '#10b981' },
  { label: 'Solar Amber', value: '#f59e0b' },
  { label: 'Crimson Flame', value: '#f43f5e' },
];

const ACHIEVEMENTS = [
  { id: 'a1', title: 'Arena Initiate', desc: 'Joined the 100-Level Pro Tech Arena', req: 0, xp: 50, color: '#22d3ee' },
  { id: 'a2', title: 'First Lock Cracked', desc: 'Completed Level 1 challenge', req: 1, xp: 100, color: '#34d399' },
  { id: 'a3', title: 'Citadel Striker', desc: 'Cleared 25 coding levels', req: 25, xp: 250, color: '#8b5cf6' },
  { id: 'a4', title: 'Neon Grid Veteran', desc: 'Cleared 50 coding levels', req: 50, xp: 500, color: '#06b6d4' },
  { id: 'a5', title: 'Vault Architect', desc: 'Cleared 75 coding levels', req: 75, xp: 750, color: '#d946ef' },
  { id: 'a6', title: '100-Level Grandmaster', desc: 'Cleared all 100 levels & unlocked Company Reward', req: 100, xp: 1500, color: '#fbbf24' },
];

export default function ProfileView({
  interns = [],
  enrollments = [],
  activeIntern = null,
  attempts = [],
  dashboard,
  selectedEnrollmentId,
  onSelectEnrollment,
  onLaunchStudentTrack,
  onRefreshAll,
  isAdminMode = false,
}) {
  const [savingColor, setSavingColor] = useState(false);
  const [colorSavedMsg, setColorSavedMsg] = useState('');
  const [enrollmentDetail, setEnrollmentDetail] = useState(null);

  const activeEnrollment =
    enrollments.find((e) => Number(e.id) === Number(selectedEnrollmentId)) ||
    enrollments[0] ||
    null;

  const playerIntern =
    (!isAdminMode && activeIntern ? activeIntern : null) ||
    interns.find((i) => Number(i.id) === Number(activeEnrollment?.intern_id)) ||
    (isAdminMode ? interns[0] : null) ||
    null;

  useEffect(() => {
    if (!activeEnrollment?.id) return;
    crmApi
      .getEnrollmentDetail(activeEnrollment.id)
      .then((res) => setEnrollmentDetail(res))
      .catch(() => setEnrollmentDetail(null));
  }, [activeEnrollment?.id, activeEnrollment?.completed_levels]);

  const handleChangeAvatarColor = async (color) => {
    if (!playerIntern || savingColor) return;
    setSavingColor(true);
    setColorSavedMsg('');
    try {
      await crmApi.updateIntern(playerIntern.id, { avatar_color: color });
      setColorSavedMsg('Avatar aura updated!');
      await onRefreshAll();
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingColor(false);
    }
  };

  if (!playerIntern) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 48 }}>
        <User size={36} color="#8b5cf6" style={{ marginBottom: 10 }} />
        <h3>No Player Profile Found</h3>
      </div>
    );
  }

  const completedLevels = Number(activeEnrollment?.completed_levels) || 0;
  const totalLevels = Number(activeEnrollment?.total_levels) || 100;
  const levelXp = Number(activeEnrollment?.total_score) || 0;
  const bossXp = Number(playerIntern.total_score) || 0;
  const totalXp = levelXp + bossXp;
  const pct = Math.round((completedLevels / Math.max(1, totalLevels)) * 100);

  const playerAttempts = attempts.filter(
    (a) => Number(a.intern_id) === Number(playerIntern.id)
  );
  const escapedBosses = playerAttempts.filter((a) => a.status === 'Escaped').length;

  const completedList = (enrollmentDetail?.levels || []).filter((l) => l.is_completed);
  const recentLevelActivity = (dashboard?.recent_level_activity || []).filter(
    (a) => Number(a.intern_id) === Number(playerIntern.id)
  );
  const earnedAchievements = ACHIEVEMENTS.filter((a) => completedLevels >= a.req);

  return (
    <div className="view-transition">
      {/* Profile Hero Banner */}
      <div className="player-profile-hero">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="badge badge-amber font-gaming">
              <Crown size={12} /> MY INTERN PROFILE
            </span>
            <span className="badge badge-cyan font-mono">{playerIntern.intern_code}</span>
            {isAdminMode && enrollments.length > 0 && (
              <select
                className="select"
                style={{ width: 'auto', minWidth: 230, padding: '5px 10px', fontSize: 12 }}
                value={activeEnrollment?.id || ''}
                onChange={(e) => onSelectEnrollment(Number(e.target.value))}
              >
                {enrollments.map((enr) => (
                  <option key={enr.id} value={enr.id}>
                    {enr.intern_name} — {enr.class_code} ({enr.completed_levels}/{enr.total_levels})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
            <div
              className="player-avatar-frame"
              style={{
                width: 74,
                height: 74,
                fontSize: 24,
                background: playerIntern.avatar_color || '#8b5cf6',
              }}
            >
              {getInitials(playerIntern.full_name)}
            </div>

            <div>
              <h2 className="font-gaming" style={{ fontSize: 23, margin: '0 0 6px' }}>
                {playerIntern.full_name}
              </h2>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <span className="badge badge-violet">{playerIntern.track}</span>
                <span className="badge badge-emerald">{playerIntern.status}</span>
                <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                  Batch: <strong style={{ color: '#f8fafc' }}>{playerIntern.batch}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Avatar Customization */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Palette size={14} color="#d946ef" /> Customize Avatar Aura:
            </span>
            {AVATAR_GRADIENTS.map((g) => (
              <button
                key={g.value}
                type="button"
                onClick={() => handleChangeAvatarColor(g.value)}
                disabled={savingColor}
                title={g.label}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  background: g.value,
                  border:
                    playerIntern.avatar_color === g.value
                      ? '2.5px solid #ffffff'
                      : '1px solid rgba(255,255,255,0.25)',
                  cursor: 'pointer',
                  boxShadow:
                    playerIntern.avatar_color === g.value ? `0 0 12px ${g.value}` : 'none',
                }}
              />
            ))}
            {colorSavedMsg && (
              <span style={{ fontSize: 12, color: '#34d399' }}>{colorSavedMsg}</span>
            )}
          </div>
        </div>

        {/* Right Stats Box */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(125px, 1fr))',
            gap: 10,
          }}
        >
          <div className="student-stat-box">
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Total XP</div>
            <div className="font-mono" style={{ fontSize: 18, fontWeight: 700, color: '#f0abfc', marginTop: 3 }}>
              <Zap size={14} style={{ verticalAlign: 'middle' }} /> {totalXp.toLocaleString()}
            </div>
          </div>
          <div className="student-stat-box">
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Levels Cleared</div>
            <div className="font-mono" style={{ fontSize: 18, fontWeight: 700, color: '#22d3ee', marginTop: 3 }}>
              {completedLevels} / {totalLevels}
            </div>
          </div>
          <div className="student-stat-box">
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Completion Rate</div>
            <div className="font-mono" style={{ fontSize: 18, fontWeight: 700, color: '#34d399', marginTop: 3 }}>
              {pct}%
            </div>
          </div>
          <div className="student-stat-box">
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Achievements</div>
            <div className="font-mono" style={{ fontSize: 18, fontWeight: 700, color: '#fbbf24', marginTop: 3 }}>
              {earnedAchievements.length} / {ACHIEVEMENTS.length}
            </div>
          </div>
        </div>
      </div>

      {/* Player Details & Achievements */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <User size={16} color="#22d3ee" /> Player Identity &amp; Squad Details
              </h3>
            </div>
            {activeEnrollment && (
              <button
                className="btn btn-sm btn-primary"
                onClick={() =>
                  onLaunchStudentTrack(activeEnrollment.id, Number(activeEnrollment.current_level) || 1)
                }
              >
                <Play size={13} /> Continue Level {activeEnrollment.current_level}
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', borderRadius: 10, background: 'var(--bg-elevated)' }}>
              <span style={{ color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <Mail size={14} color="#c4b5fd" /> Email
              </span>
              <span className="font-mono" style={{ fontSize: 12.5 }}>{playerIntern.email}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', borderRadius: 10, background: 'var(--bg-elevated)' }}>
              <span style={{ color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <GraduationCap size={14} color="#22d3ee" /> College / Guild
              </span>
              <span style={{ fontWeight: 600 }}>{playerIntern.college}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', borderRadius: 10, background: 'var(--bg-elevated)' }}>
              <span style={{ color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <ShieldCheck size={14} color="#34d399" /> Assigned Mentor
              </span>
              <span style={{ fontWeight: 600 }}>{playerIntern.mentor_name}</span>
            </div>
            <div style={{ padding: '12px', borderRadius: 10, background: 'var(--bg-elevated)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                <span style={{ color: 'var(--text-secondary)' }}>100-Level Track Completion</span>
                <strong className="font-mono" style={{ color: '#f0abfc' }}>{pct}%</strong>
              </div>
              <div className="xp-progress-track">
                <div className="xp-progress-fill" style={{ width: `${Math.max(2, pct)}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Achievements */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Award size={16} color="#d946ef" /> Unlocked Achievements
              </h3>
              <p className="card-subtitle">Milestones earned across 100 technical levels</p>
            </div>
            <span className="badge badge-amber font-mono">
              {earnedAchievements.length}/{ACHIEVEMENTS.length}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))', gap: 10 }}>
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = completedLevels >= ach.req;
              return (
                <div
                  key={ach.id}
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    border: unlocked ? `1px solid ${ach.color}66` : '1px solid var(--border-subtle)',
                    background: unlocked ? 'rgba(139, 92, 246, 0.12)' : 'var(--bg-elevated)',
                    opacity: unlocked ? 1 : 0.48,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                    <Medal size={16} color={unlocked ? ach.color : '#6b7280'} />
                    <span className={`badge ${unlocked ? 'badge-emerald' : 'badge-slate'}`} style={{ fontSize: 10, padding: '2px 7px' }}>
                      {unlocked ? `+${ach.xp} XP` : `Lvl ${ach.req}`}
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{ach.title}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {ach.desc}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Completed Levels Showcase */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={16} color="#22d3ee" /> Completed Levels History ({completedList.length})
            </h3>
            <p className="card-subtitle">
              All cleared coding levels for {playerIntern.full_name} in {activeEnrollment?.class_title || '100-Level Track'}
            </p>
          </div>
        </div>

        {completedList.length === 0 && recentLevelActivity.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: 13 }}>
            No completed levels yet. Open <strong>100 Levels</strong> and clear Level 1 to record your first victory!
          </p>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {completedList.slice(-30).reverse().map((lvl) => (
              <button
                key={lvl.id}
                type="button"
                className="btn btn-sm"
                style={{
                  background: 'rgba(16, 185, 129, 0.12)',
                  borderColor: 'rgba(16, 185, 129, 0.35)',
                  color: '#6ee7b7',
                }}
                onClick={() => onLaunchStudentTrack(activeEnrollment.id, lvl.level_number)}
              >
                <CheckCircle2 size={13} /> L{lvl.level_number} · +{lvl.points} XP
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
