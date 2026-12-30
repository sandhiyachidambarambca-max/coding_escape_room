import React, { useState } from 'react';
import {
  LayoutDashboard,
  CalendarCheck,
  Trophy,
  Gamepad2,
  Crown,
  Gift,
  Play,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Star,
  Flame,
  Zap,
  Flag,
  Award,
  Code2,
  HelpCircle,
  ArrowRight,
  CheckCircle2,
  Layers,
  Clock,
} from 'lucide-react';
import { getInitials } from '../utils/format';

const HERO_SLIDES = [
  {
    eyebrow: 'Welcome to',
    brandFirst: 'Code',
    brandAccent: 'Verse',
    subtitle: 'Company Internship Coding Escape Room!',
    desc: 'Solve 100 technical & coding levels sequentially, unlock next stages, and earn Company Rewards!',
    primaryLabel: 'Continue Playing',
    actionTab: 'levels',
  },
  {
    eyebrow: 'Season 2026',
    brandFirst: '100 ',
    brandAccent: 'Levels',
    subtitle: 'Sequential Engineering Mastery!',
    desc: 'Clear all 100 levels from Foundations to Architecture Bosses to claim Company Rewards.',
    primaryLabel: 'Open Level Map',
    actionTab: 'levels',
  },
];

export default function OverviewView({
  dashboard,
  enrollments = [],
  allEnrollments = null,
  activeIntern = null,
  rooms = [],
  authSession = null,
  selectedEnrollmentId,
  onSelectEnrollment,
  onNavigate,
  onLaunchStudentTrack,
}) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [leftSection, setLeftSection] = useState('dashboard'); // 'dashboard' | 'daily' | 'help'

  const activeSample =
    enrollments.find((e) => Number(e.id) === Number(selectedEnrollmentId)) ||
    enrollments.find((e) => Number(e.completed_levels) > 0 && e.status !== 'Completed') ||
    enrollments[0] ||
    null;

  const totalLevels = Number(activeSample?.total_levels) || 100;
  const currentLevel = Number(activeSample?.current_level) || 1;
  const completedLevels = Number(activeSample?.completed_levels) || 0;
  const earnedPoints = Number(activeSample?.total_score) || 0;
  const isAllDone = activeSample?.status === 'Completed';
  const pct = isAllDone ? 100 : Math.round((completedLevels / Math.max(1, totalLevels)) * 100);

  const globalPool = Array.isArray(allEnrollments) && allEnrollments.length > 0 ? allEnrollments : enrollments;
  const rankedList = [...globalPool].sort(
    (a, b) =>
      Number(b.completed_levels) - Number(a.completed_levels) ||
      Number(b.total_score) - Number(a.total_score)
  );
  const studentRank = activeSample
    ? Math.max(1, rankedList.findIndex((e) => String(e.id) === String(activeSample.id)) + 1)
    : globalPool.length + 1;
  const topPercent = Math.max(
    1,
    Math.round((studentRank / Math.max(1, globalPool.length)) * 100)
  );

  const periodRankings = dashboard?.period_rankings || [];
  const todayStats = activeSample
    ? periodRankings.find((p) => Number(p.intern_id) === Number(activeSample.intern_id)) || {}
    : {};
  const todayLevels = Number(todayStats.today_levels) || 0;
  const weeklyLevels = Number(todayStats.weekly_levels) || 0;
  const streakDays = Math.max(1, Math.min(30, weeklyLevels > 0 ? Math.min(7, weeklyLevels) : completedLevels > 0 ? 7 : 1));

  const badgeMilestones = [0, 1, 25, 50, 75, 100];
  const earnedBadgeCount = badgeMilestones.filter((m) => completedLevels >= m).length;

  const nextRewardTarget = completedLevels < 25 ? 25 : completedLevels < 50 ? 50 : completedLevels < 75 ? 75 : 100;
  const nextRewardPct = Math.min(100, Math.round((completedLevels / nextRewardTarget) * 100));

  const zoneIndex = currentLevel <= 25 ? 1 : currentLevel <= 50 ? 2 : currentLevel <= 75 ? 3 : 4;
  const zoneNames = {
    1: 'Zone 1 · Citadel',
    2: 'Zone 2 · Neon Grid',
    3: 'Zone 3 · SQL Vault',
    4: 'Zone 4 · Boss Spire',
  };
  const zoneLevelProgress = Math.round((((completedLevels % 25) || (completedLevels > 0 && completedLevels % 25 === 0 ? 25 : 0)) / 25) * 100);
  const rivalAbove = studentRank > 1 ? rankedList[studentRank - 2] : rankedList[1] || null;
  const xpGapToRival = rivalAbove
    ? Math.max(0, (Number(rivalAbove.total_score) || 0) - earnedPoints)
    : 0;

  const isAdminPreview = authSession?.role === 'admin';
  const slide = HERO_SLIDES[slideIdx];

  const handleContinuePlaying = () => {
    if (isAdminPreview) {
      if (activeSample) {
        onLaunchStudentTrack(activeSample.id, null);
      } else {
        onNavigate('levels');
      }
      return;
    }
    if (activeSample) {
      onLaunchStudentTrack(activeSample.id, currentLevel);
    } else {
      onNavigate('levels');
    }
  };

  return (
    <div className="cv-home-grid">
      {/* LEFT RAIL */}
      <aside className="cv-left-rail">
        <div className="cv-rail-card">
          <button
            type="button"
            className={`cv-rail-btn ${leftSection === 'dashboard' ? 'active' : ''}`}
            onClick={() => setLeftSection('dashboard')}
          >
            <LayoutDashboard size={16} />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            className={`cv-rail-btn ${leftSection === 'daily' ? 'active' : ''}`}
            onClick={() => setLeftSection((s) => (s === 'daily' ? 'dashboard' : 'daily'))}
          >
            <CalendarCheck size={16} />
            <span>Daily Challenge</span>
            <span
              className="badge"
              style={{
                marginLeft: 'auto',
                background: 'linear-gradient(135deg, #ec4899, #f43f5e)',
                color: '#fff',
                fontSize: 9.5,
                padding: '2px 7px',
              }}
            >
              New
            </span>
          </button>

          <button
            type="button"
            className="cv-rail-btn"
            onClick={() => onNavigate('rewards')}
          >
            <Trophy size={16} />
            <span>Achievements</span>
          </button>

          <button
            type="button"
            className="cv-rail-btn"
            onClick={() => onNavigate('domain')}
          >
            <Layers size={16} />
            <span>Domain</span>
            {activeIntern && activeIntern.domain_status !== 'approved' && (
              <span
                className="badge badge-amber"
                style={{ marginLeft: 'auto', fontSize: 9.5, padding: '2px 6px' }}
              >
                {activeIntern.domain_status === 'pending' ? 'Pending' : 'Select'}
              </span>
            )}
          </button>

          <button
            type="button"
            className="cv-rail-btn"
            onClick={() => onNavigate('levels')}
          >
            <Gamepad2 size={16} />
            <span>100 Levels</span>
          </button>

          <button
            type="button"
            className={`cv-rail-btn ${leftSection === 'help' ? 'active' : ''}`}
            onClick={() => setLeftSection((s) => (s === 'help' ? 'dashboard' : 'help'))}
          >
            <HelpCircle size={16} />
            <span>Help &amp; Support</span>
          </button>
        </div>

        {/* Think. Code. Win. Promo Card */}
        <div className="cv-promo-card">
          <img
            src="/images/trophy-promo.jpg"
            alt="CodeVerse Championship Trophy"
            className="cv-promo-img"
          />
          <div>
            <div className="font-gaming" style={{ fontSize: 14, fontWeight: 800, color: '#ffffff' }}>
              Think. Code. Win.
            </div>
            <div style={{ fontSize: 11.5, color: '#c4b5fd', marginTop: 3 }}>
              Be the Top Developer!
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ width: '100%' }}
            onClick={handleContinuePlaying}
          >
            Join Now <ArrowRight size={13} />
          </button>
        </div>

        {/* Bottom Left Fill Card: Live Season Zone Pulse */}
        <div className="cv-rail-card cv-rail-fill">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Flame size={14} color="#22d3ee" /> Active Zone
              </span>
              <span className="badge badge-cyan font-mono" style={{ fontSize: 9.5 }}>
                {zoneIndex}/4
              </span>
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#f8fafc' }}>
              {zoneNames[zoneIndex]}
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-secondary)', marginBottom: 5 }}>
                <span>Zone Clear</span>
                <span className="font-mono" style={{ color: '#22d3ee' }}>{isAllDone ? 100 : zoneLevelProgress}%</span>
              </div>
              <div className="xp-progress-track" style={{ height: 6 }}>
                <div className="xp-progress-fill" style={{ width: `${Math.max(6, isAllDone ? 100 : zoneLevelProgress)}%` }} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', paddingTop: 4, borderTop: '1px solid rgba(139, 92, 246, 0.14)' }}>
              <span>Today Clears: <strong style={{ color: '#f8fafc' }}>{todayLevels}</strong></span>
              <span>Completed: <strong style={{ color: '#34d399' }}>{completedLevels}/{totalLevels}</strong></span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            style={{ width: '100%', marginTop: 'auto' }}
            onClick={() => onNavigate('levels')}
          >
            <Gamepad2 size={13} color="#22d3ee" /> Open 100 Levels
          </button>
        </div>
      </aside>

      {/* CENTER STAGE */}
      <div className="cv-center-stage">
        {/* Optional Daily Challenge or Help Drawer when toggled from Left Rail */}
        {leftSection === 'daily' && (
          <div
            className="card"
            style={{
              borderColor: 'rgba(236, 72, 153, 0.5)',
              background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.14), rgba(17, 20, 38, 0.96))',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 14,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span className="badge badge-rose">DAILY MISSION · +150 BONUS XP</span>
                <span className="font-mono" style={{ fontSize: 11.5, color: '#22d3ee' }}>
                  Today: {todayLevels}/1 cleared
                </span>
              </div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>
                Clear Level {currentLevel} ({activeSample?.current_task_title || 'Next Open Challenge'})
              </div>
            </div>
            <button className="btn btn-primary btn-sm" onClick={handleContinuePlaying}>
              <Play size={13} /> Start Daily Mission
            </button>
          </div>
        )}

        {leftSection === 'help' && (
          <div className="card" style={{ borderColor: 'rgba(34, 211, 238, 0.45)' }}>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>
              How CodeVerse Works
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              Complete <strong>100 sequential coding levels</strong> one by one to unlock new stages,
              earn XP &amp; badges, climb the <strong>Leaderboard</strong>, and unlock your{' '}
              <strong>Company Reward</strong> at Level 100.
            </div>
          </div>
        )}

        {!isAdminPreview && activeIntern && (
          <div
            className="card"
            style={{
              padding: '13px 16px',
              borderColor:
                activeIntern.domain_status === 'approved'
                  ? 'rgba(16, 185, 129, 0.45)'
                  : activeIntern.domain_status === 'pending'
                  ? 'rgba(245, 158, 11, 0.5)'
                  : 'rgba(34, 211, 238, 0.5)',
              background:
                activeIntern.domain_status === 'approved'
                  ? 'rgba(16, 185, 129, 0.08)'
                  : activeIntern.domain_status === 'pending'
                  ? 'rgba(245, 158, 11, 0.09)'
                  : 'rgba(34, 211, 238, 0.09)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {activeIntern.domain_status === 'pending' ? (
                <Clock size={18} color="#fbbf24" />
              ) : activeIntern.domain_status === 'approved' ? (
                <CheckCircle2 size={18} color="#34d399" />
              ) : (
                <Layers size={18} color="#22d3ee" />
              )}
              <div>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                  {activeIntern.domain_status === 'approved'
                    ? `Active Domain: ${activeIntern.requested_domain || activeIntern.track}`
                    : activeIntern.domain_status === 'pending'
                    ? `Domain Pending Admin Approval: ${activeIntern.requested_domain}`
                    : 'Choose Your Specialization Domain'}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {activeIntern.domain_status === 'approved'
                    ? `Your 100 ${activeIntern.requested_domain || activeIntern.track} Escape Room questions are unlocked.`
                    : activeIntern.domain_status === 'pending'
                    ? 'Once Admin approves your requested domain, your 100 coding levels unlock automatically.'
                    : 'Pick Java, MERN Stack, Data Science, AI, React.js, Python, Machine Learning, DevOps, or Web Development.'}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => onNavigate('domain')}
            >
              <Layers size={13} />{' '}
              {activeIntern.domain_status === 'approved' ? 'Change Domain' : 'Open Domain'}
            </button>
          </div>
        )}

        {/* HERO BANNER */}
        <section
          className="cv-hero"
          style={{ backgroundImage: 'url(/images/hero-portal.jpg)' }}
        >
          <div className="cv-hero-content">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 15, fontWeight: 600, color: '#e2e8f0' }}>
                {slide.eyebrow}
              </span>
              {authSession?.role === 'student' && (
                <span className="badge badge-cyan font-mono" style={{ fontSize: 11 }}>
                  {authSession.loginId} · {activeSample?.intern_name || authSession.name}
                </span>
              )}
              {authSession?.role !== 'student' && enrollments.length > 0 && (
                <select
                  className="select"
                  style={{
                    width: 'auto',
                    padding: '3px 9px',
                    fontSize: 11.5,
                    background: 'rgba(12, 14, 28, 0.8)',
                    borderColor: 'rgba(139, 92, 246, 0.45)',
                  }}
                  value={activeSample?.id || ''}
                  onChange={(e) => onSelectEnrollment(Number(e.target.value))}
                >
                  {enrollments.map((enr) => (
                    <option key={enr.id} value={enr.id}>
                      {enr.intern_name} (Lv.{enr.current_level})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <h2
              className="font-gaming"
              style={{
                fontSize: 38,
                fontWeight: 800,
                lineHeight: 1.05,
                margin: 0,
                letterSpacing: '-0.01em',
              }}
            >
              <span style={{ color: '#ffffff' }}>{slide.brandFirst}</span>
              <span
                style={{
                  background: 'linear-gradient(90deg, #a855f7, #ec4899)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {slide.brandAccent}
              </span>
            </h2>

            <div style={{ fontSize: 15.5, fontWeight: 700, color: '#f8fafc' }}>
              {slide.subtitle}
            </div>
            <p style={{ margin: 0, fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.5 }}>
              {slide.desc}
            </p>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
              <button
                type="button"
                className="btn btn-primary"
                style={{ padding: '10px 18px', fontSize: 13 }}
                onClick={() =>
                  slide.actionTab === 'levels'
                    ? handleContinuePlaying()
                    : onNavigate(slide.actionTab)
                }
              >
                <Play size={14} fill="currentColor" />{' '}
                {isAdminPreview ? 'Monitor 100 Levels' : slide.primaryLabel}
              </button>
              <button
                type="button"
                className="btn"
                style={{
                  background: 'rgba(17, 20, 38, 0.78)',
                  borderColor: 'rgba(139, 92, 246, 0.45)',
                  padding: '10px 16px',
                  fontSize: 13,
                }}
                onClick={() => onNavigate('profile')}
              >
                <BarChart3 size={14} color="#22d3ee" /> View Progress
              </button>
            </div>
          </div>

          {/* Hero Carousel Dots & Arrows */}
          <div className="cv-hero-controls">
            <button
              type="button"
              className="btn btn-sm"
              style={{ padding: '4px 6px', borderRadius: 999 }}
              onClick={() =>
                setSlideIdx((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
              }
              aria-label="Previous slide"
            >
              <ChevronLeft size={14} />
            </button>
            {HERO_SLIDES.map((s, idx) => (
              <button
                key={s.brandAccent}
                type="button"
                className={`cv-dot ${idx === slideIdx ? 'active' : ''}`}
                onClick={() => setSlideIdx(idx)}
                aria-label={`Slide ${idx + 1}`}
              />
            ))}
            <button
              type="button"
              className="btn btn-sm"
              style={{ padding: '4px 6px', borderRadius: 999 }}
              onClick={() => setSlideIdx((i) => (i + 1) % HERO_SLIDES.length)}
              aria-label="Next slide"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </section>

        {/* STATS RIBBON */}
        <div className="cv-stats-ribbon">
          <div className="cv-stat-cell">
            <Gamepad2 size={20} color="#38bdf8" />
            <div>
              <div className="font-mono" style={{ fontWeight: 700, fontSize: 15 }}>
                {totalLevels}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Levels</div>
            </div>
          </div>

          <div className="cv-stat-cell">
            <CheckCircle2 size={20} color="#34d399" />
            <div>
              <div className="font-mono" style={{ fontWeight: 700, fontSize: 15 }}>
                {completedLevels}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Cleared</div>
            </div>
          </div>

          <div className="cv-stat-cell">
            <Star size={20} color="#fbbf24" fill="#fbbf24" />
            <div>
              <div className="font-mono" style={{ fontWeight: 700, fontSize: 15 }}>
                {earnedPoints.toLocaleString()}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Total XP</div>
            </div>
          </div>

          <div className="cv-stat-cell" style={{ borderRight: 'none' }}>
            <Flame size={20} color="#f97316" />
            <div>
              <div className="font-mono" style={{ fontWeight: 700, fontSize: 15 }}>
                {streakDays} Day
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Streak</div>
            </div>
          </div>

          <button
            type="button"
            className="cv-rank-pill"
            onClick={() => onNavigate('leaderboard')}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Crown size={22} color="#fde047" />
              <div style={{ textAlign: 'left' }}>
                <div className="font-gaming" style={{ fontSize: 14, fontWeight: 800 }}>
                  Rank #{studentRank}
                </div>
                <div style={{ fontSize: 11, color: '#f3e8ff' }}>
                  Top {topPercent}% Players
                </div>
              </div>
            </div>
            <ChevronRight size={17} />
          </button>
        </div>

        {/* 3 FEATURE GAME CARDS */}
        <div className="cv-feature-grid">
          <div
            className="cv-feature-card theme-blue"
            onClick={handleContinuePlaying}
          >
            <img
              src="/images/card-100levels.jpg"
              alt="100 Levels"
              className="cv-feature-art"
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, color: '#ffffff' }}>
                100 Levels
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                Complete 100 levels of coding challenges
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              style={{ width: '100%', marginTop: 'auto' }}
            >
              Start Journey <ArrowRight size={13} />
            </button>
          </div>

          <div
            className="cv-feature-card theme-gold"
            onClick={() => onNavigate('leaderboard')}
          >
            <img
              src="/images/card-leaderboard.jpg"
              alt="Leaderboard"
              className="cv-feature-art"
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, color: '#ffffff' }}>
                Leaderboard
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                Compete with top developers
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              style={{
                width: '100%',
                marginTop: 'auto',
                background: 'linear-gradient(135deg, #b45309, #92400e)',
                borderColor: 'rgba(245, 158, 11, 0.55)',
              }}
            >
              View Rankings <ArrowRight size={13} />
            </button>
          </div>

          <div
            className="cv-feature-card theme-teal"
            onClick={() => onNavigate('rewards')}
          >
            <img
              src="/images/card-rewards.jpg"
              alt="Rewards Vault"
              className="cv-feature-art"
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, color: '#ffffff' }}>
                Rewards Vault
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                Earn rewards &amp; badges
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              style={{
                width: '100%',
                marginTop: 'auto',
                background: 'linear-gradient(135deg, #047857, #065f46)',
                borderColor: 'rgba(16, 185, 129, 0.55)',
              }}
            >
              Claim Rewards <ArrowRight size={13} />
            </button>
          </div>
        </div>

        {/* BOTTOM ROW: Continue Your Journey + Quick Access */}
        <div className="grid-2" style={{ gridTemplateColumns: '1.35fr 1fr' }}>
          <div className="card" style={{ padding: 16 }}>
            <div className="card-header" style={{ marginBottom: 12 }}>
              <h3 style={{ fontSize: 14.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Zap size={15} color="#a855f7" /> Continue Your Journey
              </h3>
              <button
                type="button"
                style={{ background: 'none', border: 'none', color: '#c084fc', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}
                onClick={() => onNavigate('levels')}
              >
                View All →
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: 12,
                borderRadius: 13,
                background: 'rgba(24, 28, 53, 0.72)',
                border: '1px solid rgba(139, 92, 246, 0.25)',
                flexWrap: 'wrap',
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 48,
                  borderRadius: 11,
                  background: 'linear-gradient(135deg, #1e3a8a, #7c3aed)',
                  display: 'grid',
                  placeItems: 'center',
                  color: '#38bdf8',
                  flexShrink: 0,
                }}
              >
                <Code2 size={24} />
              </div>

              <div style={{ flex: 1, minWidth: 160 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>
                  {isAllDone ? 'Level 100 Completed!' : `Level ${currentLevel}`}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginBottom: 7 }}>
                  {activeSample?.current_task_title || activeSample?.class_title || 'Coding Challenge'}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div className="xp-progress-track" style={{ flex: 1, height: 6 }}>
                    <div className="xp-progress-fill" style={{ width: `${Math.max(4, pct)}%` }} />
                  </div>
                  <span className="font-mono" style={{ fontSize: 11.5, color: '#f0abfc', fontWeight: 700 }}>
                    {pct}%
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleContinuePlaying}
              >
                Continue <ArrowRight size={13} />
              </button>
            </div>
          </div>

          <div className="card" style={{ padding: 16 }}>
            <div className="card-header" style={{ marginBottom: 12 }}>
              <h3 style={{ fontSize: 14.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Zap size={15} color="#fbbf24" /> Quick Access
              </h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button
                type="button"
                className="btn btn-sm"
                style={{ justifyContent: 'flex-start', padding: '10px 12px' }}
                onClick={() => setLeftSection('daily')}
              >
                <CalendarCheck size={15} color="#f472b6" /> Daily Challenge
              </button>
              <button
                type="button"
                className="btn btn-sm"
                style={{ justifyContent: 'flex-start', padding: '10px 12px' }}
                onClick={() => onNavigate('profile')}
              >
                <Trophy size={15} color="#fbbf24" /> My Achievements
              </button>
              <button
                type="button"
                className="btn btn-sm"
                style={{ justifyContent: 'flex-start', padding: '10px 12px' }}
                onClick={() => onNavigate('rewards')}
              >
                <Gift size={15} color="#34d399" /> Rewards Vault
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT RAIL */}
      <aside className="cv-right-rail">
        {/* Player Profile Widget */}
        <div className="cv-profile-widget">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Crown size={15} color="#fbbf24" /> Player Profile
            </span>
            <button
              type="button"
              style={{ background: 'none', border: 'none', color: '#9ca3af', fontSize: 11.5, cursor: 'pointer' }}
              onClick={() => onNavigate('profile')}
            >
              View →
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              className="player-avatar-frame"
              style={{
                width: 50,
                height: 50,
                fontSize: 16,
                borderRadius: '50%',
                background: activeSample?.avatar_color || 'linear-gradient(135deg, #8b5cf6, #d946ef)',
              }}
            >
              {getInitials(activeSample?.intern_name || 'PL')}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 14.5 }}>
                {activeSample ? activeSample.intern_name : 'Challenger'}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                {activeSample?.track || 'Developer'}
              </div>
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span className="badge badge-violet font-mono" style={{ fontSize: 10.5 }}>
                Lv. {currentLevel}
              </span>
              <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                {completedLevels} / {totalLevels} Lvls
              </span>
            </div>
            <div className="xp-progress-track" style={{ height: 7 }}>
              <div className="xp-progress-fill" style={{ width: `${Math.max(4, pct)}%` }} />
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 6,
              paddingTop: 6,
              borderTop: '1px solid var(--border-subtle)',
              textAlign: 'center',
            }}
          >
            <div>
              <Star size={14} color="#fbbf24" style={{ marginBottom: 2 }} />
              <div className="font-mono" style={{ fontWeight: 700, fontSize: 12.5 }}>
                {earnedPoints}
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>Total XP</div>
            </div>
            <div>
              <Flag size={14} color="#34d399" style={{ marginBottom: 2 }} />
              <div className="font-mono" style={{ fontWeight: 700, fontSize: 12.5 }}>
                {completedLevels}
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>Levels Done</div>
            </div>
            <div>
              <Trophy size={14} color="#c084fc" style={{ marginBottom: 2 }} />
              <div className="font-mono" style={{ fontWeight: 700, fontSize: 12.5 }}>
                {earnedBadgeCount}
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>Badges</div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-sm"
            style={{ width: '100%' }}
            onClick={() => onNavigate('profile')}
          >
            View Profile <ArrowRight size={13} />
          </button>
        </div>

        {/* Achievements Widget */}
        <div className="cv-profile-widget">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Award size={15} color="#fbbf24" /> Achievements
            </span>
            <button
              type="button"
              style={{ background: 'none', border: 'none', color: '#9ca3af', fontSize: 11.5, cursor: 'pointer' }}
              onClick={() => onNavigate('rewards')}
            >
              View All →
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
            {[
              { title: 'First Win', xp: '+100 XP', ok: completedLevels >= 1, color: '#a855f7' },
              { title: '25 Levels', xp: '+500 XP', ok: completedLevels >= 25, color: '#fbbf24' },
              { title: 'Debugger', xp: '+750 XP', ok: completedLevels >= 50, color: '#22d3ee' },
            ].map((b) => (
              <div
                key={b.title}
                className="cv-badge-hex"
                style={{
                  opacity: b.ok ? 1 : 0.5,
                  borderColor: b.ok ? `${b.color}66` : undefined,
                }}
              >
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 9,
                    background: `${b.color}22`,
                    display: 'grid',
                    placeItems: 'center',
                    color: b.color,
                  }}
                >
                  {b.ok ? <CheckCircle2 size={16} /> : <Award size={16} />}
                </div>
                <div style={{ fontSize: 10.5, fontWeight: 700, lineHeight: 1.2 }}>{b.title}</div>
                <div className="font-mono" style={{ fontSize: 9.5, color: b.color }}>
                  {b.xp}
                </div>
              </div>
            ))}
          </div>

          {/* Next Reward Card */}
          <button
            type="button"
            onClick={() => onNavigate('rewards')}
            style={{
              width: '100%',
              textAlign: 'left',
              cursor: 'pointer',
              padding: 12,
              borderRadius: 12,
              background: 'rgba(124, 58, 237, 0.14)',
              border: '1px solid rgba(139, 92, 246, 0.3)',
              color: 'inherit',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Gift size={16} color="#fbbf24" />
                <strong style={{ fontSize: 12.5 }}>Next Reward</strong>
              </span>
              <span style={{ fontSize: 11, color: '#c084fc', fontWeight: 600 }}>Open →</span>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginBottom: 8 }}>
              {isAllDone
                ? `Unlocked ${activeSample?.reward_value || 'Company Reward'}!`
                : `Complete ${nextRewardTarget} Levels to unlock milestone & Company Reward!`}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div className="xp-progress-track" style={{ flex: 1, height: 6 }}>
                <div className="xp-progress-fill" style={{ width: `${Math.max(4, nextRewardPct)}%` }} />
              </div>
              <span className="font-mono" style={{ fontSize: 11, color: '#c4b5fd' }}>
                {completedLevels}/{nextRewardTarget}
              </span>
            </div>
          </button>
        </div>

        {/* Bottom Right Fill Card: Personal Rank & Grand Prize */}
        <div className="cv-profile-widget cv-rail-fill">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Crown size={14} color="#22d3ee" /> My Standing
              </span>
              <span className="badge badge-violet font-mono" style={{ fontSize: 10 }}>
                #{studentRank} / {enrollments.length || 1}
              </span>
            </div>

            <div
              style={{
                padding: '9px 10px',
                borderRadius: 11,
                background: 'rgba(24, 28, 53, 0.72)',
                border: '1px solid rgba(139, 92, 246, 0.22)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                  Remaining to L100
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 700 }}>
                  {isAllDone ? 'All 100 Levels Cleared!' : `${Math.max(0, totalLevels - completedLevels)} Levels Left`}
                </div>
              </div>
              <span className="badge badge-amber font-mono" style={{ fontSize: 10.5, flexShrink: 0 }}>
                Top {topPercent}%
              </span>
            </div>

            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Grand Prize:</span>
              <strong style={{ color: '#34d399', fontSize: 11.5 }}>
                {activeSample?.reward_value || '₹50,000 + PPO'}
              </strong>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-sm"
            style={{ width: '100%', marginTop: 'auto' }}
            onClick={() => onNavigate('leaderboard')}
          >
            View All Rankings <ArrowRight size={13} />
          </button>
        </div>
      </aside>
    </div>
  );
}
