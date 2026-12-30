import React, { useMemo, useState } from 'react';
import {
  Crown,
  Trophy,
  Zap,
  Medal,
  Play,
  Award,
  Swords,
  Calendar,
} from 'lucide-react';
import { getInitials } from '../utils/format';

function getPlayerTier(totalXp, levelsCleared) {
  if (levelsCleared >= 100) return { title: 'Grandmaster', badge: 'badge-amber' };
  if (levelsCleared >= 75 || totalXp >= 5000) return { title: 'Architect', badge: 'badge-violet' };
  if (levelsCleared >= 40 || totalXp >= 2500) return { title: 'Specialist', badge: 'badge-cyan' };
  if (levelsCleared >= 10 || totalXp >= 600) return { title: 'Challenger', badge: 'badge-emerald' };
  return { title: 'Apprentice', badge: 'badge-slate' };
}

export default function LeaderboardsView({
  interns = [],
  enrollments = [],
  dashboard,
  currentInternId = null,
  onLaunchStudentTrack,
  onNavigate,
  isAdminMode = false,
}) {
  const [period, setPeriod] = useState('global'); // 'global' | 'weekly' | 'monthly'
  const [trackFilter, setTrackFilter] = useState('All');

  const periodMap = useMemo(() => {
    const m = new Map();
    (dashboard?.period_rankings || []).forEach((row) => {
      m.set(Number(row.intern_id), row);
    });
    return m;
  }, [dashboard?.period_rankings]);

  const rankedPlayers = useMemo(() => {
    const map = new Map();

    interns.forEach((intern) => {
      const iid = Number(intern.id);
      const pr = periodMap.get(iid) || {};
      map.set(iid, {
        intern_id: iid,
        intern_code: intern.intern_code,
        full_name: intern.full_name,
        track: intern.track,
        batch: intern.batch,
        college: intern.college,
        avatar_color: intern.avatar_color,
        escape_xp: Number(intern.total_score) || 0,
        rooms_escaped: Number(intern.escaped_rooms) || 0,
        level_xp: 0,
        max_levels_cleared: 0,
        weekly_xp: Number(pr.weekly_xp) || 0,
        monthly_xp: Number(pr.monthly_xp) || 0,
        weekly_levels: Number(pr.weekly_levels) || 0,
        monthly_levels: Number(pr.monthly_levels) || 0,
        primary_enrollment_id: null,
        has_reward: false,
      });
    });

    enrollments.forEach((enr) => {
      const iid = Number(enr.intern_id);
      const pr = periodMap.get(iid) || {};
      const existing = map.get(iid) || {
        intern_id: iid,
        intern_code: enr.intern_code,
        full_name: enr.intern_name,
        track: enr.track,
        batch: enr.intern_batch,
        college: '',
        avatar_color: enr.avatar_color,
        escape_xp: 0,
        rooms_escaped: 0,
        level_xp: 0,
        max_levels_cleared: 0,
        weekly_xp: Number(pr.weekly_xp) || 0,
        monthly_xp: Number(pr.monthly_xp) || 0,
        weekly_levels: Number(pr.weekly_levels) || 0,
        monthly_levels: Number(pr.monthly_levels) || 0,
        primary_enrollment_id: Number(enr.id),
        has_reward: false,
      };
      existing.level_xp += Number(enr.total_score) || 0;
      if ((Number(enr.completed_levels) || 0) >= existing.max_levels_cleared) {
        existing.max_levels_cleared = Number(enr.completed_levels) || 0;
        existing.primary_enrollment_id = Number(enr.id);
      }
      if (enr.reward_status) {
        existing.has_reward = true;
      }
      map.set(iid, existing);
    });

    return Array.from(map.values())
      .map((p) => {
        const globalXp = p.level_xp + p.escape_xp;
        const activeXp =
          period === 'weekly' ? p.weekly_xp : period === 'monthly' ? p.monthly_xp : globalXp;
        const activeLevels =
          period === 'weekly'
            ? p.weekly_levels
            : period === 'monthly'
            ? p.monthly_levels
            : p.max_levels_cleared;
        return {
          ...p,
          global_xp: globalXp,
          active_xp: activeXp,
          active_levels: activeLevels,
          tier: getPlayerTier(globalXp, p.max_levels_cleared),
        };
      })
      .sort(
        (a, b) =>
          b.active_xp - a.active_xp ||
          b.active_levels - a.active_levels ||
          b.global_xp - a.global_xp
      );
  }, [interns, enrollments, periodMap, period]);

  const filteredPlayers = rankedPlayers.filter(
    (p) => trackFilter === 'All' || p.track === trackFilter
  );

  const topThree = rankedPlayers.slice(0, 3);
  const podiumOrder = [topThree[1], topThree[0], topThree[2]].filter(Boolean);
  const tracks = [
    'All',
    'Java',
    'Python',
    'MERN Stack',
    'React.js',
    'Data Science',
    'AI',
    'Machine Learning',
    'DevOps',
    'Web Development',
  ];

  const periodLabel =
    period === 'weekly' ? 'Weekly (7 Days)' : period === 'monthly' ? 'Monthly (30 Days)' : 'Global All-Time';

  return (
    <div className="view-transition">
      {/* Header Banner with Global / Weekly / Monthly Switcher */}
      <div
        className="card"
        style={{
          borderColor: 'rgba(139, 92, 246, 0.45)',
          background:
            'linear-gradient(135deg, rgba(124, 58, 237, 0.2), rgba(217, 70, 239, 0.12), var(--bg-surface))',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span className="badge badge-amber">
              <Crown size={13} /> {periodLabel}
            </span>
            <span className="badge badge-cyan font-mono">{rankedPlayers.length} Ranked Players</span>
          </div>
          <h2 className="font-gaming" style={{ fontSize: 21 }}>
            HALL OF FAME — LEADERBOARD
          </h2>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>
            Switch between Global, Weekly, and Monthly technical XP standings
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 6, background: 'rgba(8, 9, 18, 0.75)', padding: 4, borderRadius: 11, border: '1px solid var(--border-subtle)' }}>
            {[
              { id: 'global', label: 'Global' },
              { id: 'weekly', label: 'Weekly' },
              { id: 'monthly', label: 'Monthly' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`btn btn-sm ${period === tab.id ? 'btn-primary' : ''}`}
                onClick={() => setPeriod(tab.id)}
              >
                <Calendar size={13} /> {tab.label}
              </button>
            ))}
          </div>

          <button className="btn btn-sm btn-cyan" onClick={() => onNavigate('levels')}>
            <Swords size={14} /> Climb Rank
          </button>
        </div>
      </div>

      {/* Top 3 Champions Podium */}
      {podiumOrder.length > 0 && (
        <div className="podium-grid">
          {podiumOrder.map((player) => {
            const rank = rankedPlayers.findIndex((x) => x.intern_id === player.intern_id) + 1;
            const rankClass = rank === 1 ? 'rank-1' : rank === 2 ? 'rank-2' : 'rank-3';
            const crownColor = rank === 1 ? '#f0abfc' : rank === 2 ? '#22d3ee' : '#c4b5fd';

            return (
              <div key={player.intern_id} className={`podium-card ${rankClass}`}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: crownColor }}>
                  {rank === 1 ? <Crown size={21} /> : <Medal size={19} />}
                  <span className="font-gaming" style={{ fontSize: 14, fontWeight: 800 }}>
                    RANK #{rank}
                  </span>
                </div>

                <div
                  className="player-avatar-frame"
                  style={{
                    background: player.avatar_color || 'linear-gradient(135deg, #8b5cf6, #d946ef)',
                    borderColor: crownColor,
                  }}
                >
                  {getInitials(player.full_name)}
                </div>

                <div>
                  <div style={{ fontWeight: 700, fontSize: 15.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span>{player.full_name}</span>
                    {currentInternId && Number(player.intern_id) === Number(currentInternId) && (
                      <span className="badge badge-emerald" style={{ fontSize: 9.5, padding: '2px 7px' }}>
                        YOU
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {player.track} · {player.intern_code}
                  </div>
                </div>

                <span className={`badge ${player.tier.badge}`}>{player.tier.title}</span>

                <div
                  className="font-mono"
                  style={{ fontSize: 21, fontWeight: 800, color: crownColor }}
                >
                  {player.active_xp.toLocaleString()} XP
                </div>

                <div
                  style={{
                    width: '100%',
                    display: 'flex',
                    justifyContent: 'space-around',
                    paddingTop: 8,
                    borderTop: '1px solid var(--border-subtle)',
                    fontSize: 12,
                    color: 'var(--text-secondary)',
                  }}
                >
                  <span>
                    <strong style={{ color: '#34d399' }}>{player.active_levels}</strong>{' '}
                    {period === 'global' ? '/100 Lvls' : 'Lvls'}
                  </span>
                  <span>
                    <strong style={{ color: '#22d3ee' }}>{player.tier.title}</strong>
                  </span>
                </div>

                {player.primary_enrollment_id &&
                  (isAdminMode || Number(player.intern_id) === Number(currentInternId)) && (
                    <button
                      className="btn btn-sm btn-cyan"
                      style={{ width: '100%' }}
                      onClick={() => onLaunchStudentTrack(player.primary_enrollment_id)}
                    >
                      <Play size={13} /> {isAdminMode ? 'Inspect Quest Track' : 'Open My Map'}
                    </button>
                  )}
              </div>
            );
          })}
        </div>
      )}

      {/* Global / Weekly / Monthly Player Standings Table */}
      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Trophy size={17} color="#d946ef" /> {periodLabel} Standings
            </h3>
            <p className="card-subtitle">
              Real-time player rankings by Technical XP, 100-Level clears, and Boss escapes
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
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
        </div>

        <div className="table-wrap">
          <table className="crm-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Student Intern</th>
                <th>Skill Track &amp; Tier</th>
                <th>100-Level Progress</th>
                <th>Company Reward</th>
                <th>{periodLabel} XP</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredPlayers.map((p, idx) => {
                const isSelf = currentInternId && Number(p.intern_id) === Number(currentInternId);
                return (
                <tr
                  key={p.intern_id}
                  style={isSelf ? { background: 'rgba(34, 211, 238, 0.08)' } : undefined}
                >
                  <td
                    className="font-gaming"
                    style={{
                      fontWeight: 800,
                      fontSize: 14.5,
                      color: idx === 0 ? '#f0abfc' : idx === 1 ? '#22d3ee' : idx === 2 ? '#c4b5fd' : '#94a3b8',
                    }}
                  >
                    #{idx + 1}
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        className="avatar-circle"
                        style={{ background: p.avatar_color || '#8b5cf6' }}
                      >
                        {getInitials(p.full_name)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                          {p.full_name}
                          {isSelf && (
                            <span className="badge badge-emerald" style={{ fontSize: 9.5, padding: '2px 6px' }}>
                              YOU
                            </span>
                          )}
                          {p.has_reward && (
                            <Award size={14} color="#fbbf24" title="Company Reward Unlocked" />
                          )}
                        </div>
                        <div className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {p.intern_code} · {p.batch}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span className="badge badge-violet">{p.track}</span>
                      <span className={`badge ${p.tier.badge}`}>{p.tier.title}</span>
                    </div>
                  </td>
                  <td style={{ minWidth: 165 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                      <span>{p.max_levels_cleared} / 100 Levels</span>
                      <span className="font-mono">{p.max_levels_cleared}%</span>
                    </div>
                    <div className="xp-progress-track" style={{ height: 7 }}>
                      <div
                        className="xp-progress-fill"
                        style={{ width: `${Math.max(2, p.max_levels_cleared)}%` }}
                      />
                    </div>
                  </td>
                  <td>
                    {p.has_reward || p.max_levels_cleared >= 100 ? (
                      <span className="badge badge-emerald">Unlocked</span>
                    ) : (
                      <span className="badge badge-slate font-mono">
                        {p.max_levels_cleared}/100
                      </span>
                    )}
                  </td>
                  <td className="font-mono" style={{ fontWeight: 800, color: '#f0abfc', fontSize: 13.5 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Zap size={14} /> {p.active_xp.toLocaleString()} XP
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    {p.primary_enrollment_id && (isAdminMode || isSelf) ? (
                      <button
                        className="btn btn-sm btn-cyan"
                        onClick={() => onLaunchStudentTrack(p.primary_enrollment_id)}
                      >
                        <Play size={13} /> {isAdminMode ? 'Open Map' : 'My Track'}
                      </button>
                    ) : isAdminMode ? (
                      <button className="btn btn-sm" onClick={() => onNavigate('classes')}>
                        Enroll
                      </button>
                    ) : (
                      <span className="badge badge-slate font-mono">Rank #{idx + 1}</span>
                    )}
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
