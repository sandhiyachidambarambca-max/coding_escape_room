import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Home,
  Gamepad2,
  Crown,
  Gift,
  GraduationCap,
  Users,
  Database,
  RefreshCw,
  AlertTriangle,
  Menu,
  X,
  LogOut,
  User,
  Bell,
  ShieldCheck,
  UserCheck,
  Eye,
  Layers,
} from 'lucide-react';
import { crmApi } from './api/client';
import { getInitials } from './utils/format';
import OverviewView from './components/OverviewView';
import AdminMonitorView from './components/AdminMonitorView';
import InternsDirectoryView from './components/InternsDirectoryView';
import AdminClassesView from './components/AdminClassesView';
import StudentLevelsView from './components/StudentLevelsView';
import StudentDomainView from './components/StudentDomainView';
import CompanyRewardsView from './components/CompanyRewardsView';
import LeaderboardsView from './components/LeaderboardsView';
import ProfileView from './components/ProfileView';
import PortalAuthView, { toStudentCode } from './components/PortalAuthView';

const SESSION_STORAGE_KEY = 'codeverse_portal_session_v1';

const PLAYER_NAV = [
  { id: 'overview', label: 'Arena Home', icon: Home },
  { id: 'domain', label: 'Domain', icon: Layers },
  { id: 'levels', label: '100 Levels', icon: Gamepad2 },
  { id: 'leaderboard', label: 'Leaderboard', icon: Crown },
  { id: 'rewards', label: 'Rewards Vault', icon: Gift },
  { id: 'profile', label: 'Profile', icon: User },
];

const ADMIN_NAV = [
  { id: 'monitor', label: 'Admin Monitor', icon: Eye },
  { id: 'classes', label: 'Levels & Questions', icon: GraduationCap },
  { id: 'interns', label: 'Manage Students', icon: Users },
  { id: 'rewards', label: 'Manage Rewards', icon: Gift },
];

const ADMIN_SECTION_META = {
  monitor: {
    title: 'CRM Monitor & Student Analytics',
    subtitle: 'Track total students, active cohorts, completed vs pending levels & lifecycle progress',
  },
  classes: {
    title: '100-Level Escape Curriculum',
    subtitle: 'Manage coding level packs, escape questions, hints & batch assignments',
  },
  interns: {
    title: 'Manage Students & Enrollments',
    subtitle: 'Onboard interns, assign tracks & inspect individual level unlocks',
  },
  rewards: {
    title: 'Company Rewards & Certificates',
    subtitle: 'Approve completion payouts, certificates & milestone bonus XP claims',
  },
  levels: {
    title: 'Read-Only Escape Level Inspector',
    subtitle: 'Audit room clues, locks & expected solutions without student play controls',
  },
  leaderboard: {
    title: 'Intern Standings & Rankings',
    subtitle: 'Cohort-wide XP and level completion leaderboard',
  },
  profile: {
    title: 'Student Lifecycle Inspector',
    subtitle: 'Detailed student progress, streak & earned badges',
  },
};

const ADMIN_ONLY_TABS = new Set(['monitor', 'classes', 'interns']);

function getInitialPortalChoice() {
  try {
    const qs = new URLSearchParams(window.location.search);
    if (qs.get('portal') === 'admin' || qs.get('admin') === '1' || window.location.hash === '#admin') {
      return 'admin';
    }
  } catch {
    // ignore
  }
  return 'student';
}

function readStoredSession() {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && (parsed.role === 'admin' || parsed.role === 'student')) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

export default function App() {
  const [authSession, setAuthSession] = useState(() => readStoredSession());
  const [initialPortal] = useState(() => getInitialPortalChoice());
  const isAdminMode = authSession?.role === 'admin';

  const [activeTab, setActiveTab] = useState(() =>
    readStoredSession()?.role === 'admin' ? 'monitor' : 'overview'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [introState, setIntroState] = useState('active'); // 'active' | 'fading' | 'done'

  const [selectedAttemptId, setSelectedAttemptId] = useState(null);
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState(() => {
    const saved = readStoredSession();
    return saved?.role === 'student' && saved?.enrollmentId ? Number(saved.enrollmentId) : null;
  });
  const [launchLevelTarget, setLaunchLevelTarget] = useState(null);

  const [dashboard, setDashboard] = useState(null);
  const [interns, setInterns] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [classes, setClasses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [rewardsData, setRewardsData] = useState({
    rewards: [],
    catalog: [],
    bonus_claims: [],
    summary: {},
    approaching: [],
  });
  const [health, setHealth] = useState({ checked: false, db_connected: false, error: null });
  const [loading, setLoading] = useState(true);
  const [initializingDb, setInitializingDb] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState([]);
  const notifRef = useRef(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const h = await crmApi.health();
      setHealth({
        checked: true,
        db_connected: Boolean(h.db_connected),
        error: h.db_error || null,
      });

      if (h.db_connected) {
        const [dashRes, intRes, roomRes, attRes, clsRes, enrRes, rewRes] = await Promise.all([
          crmApi.getDashboard(),
          crmApi.getInterns(),
          crmApi.getRooms(),
          crmApi.getAttempts(),
          crmApi.getClasses(),
          crmApi.getEnrollments(),
          crmApi.getRewards(),
        ]);
        setDashboard(dashRes);
        setInterns(intRes.interns || []);
        setRooms(roomRes.rooms || []);
        setAttempts(attRes.attempts || []);
        setClasses(clsRes.classes || []);
        const enrList = enrRes.enrollments || [];
        setEnrollments(enrList);
        setSelectedEnrollmentId((prev) => {
          const saved = readStoredSession();
          if (saved?.role === 'student' && saved?.internId) {
            const matchedIntern = (intRes.interns || []).find(
              (i) => Number(i.id) === Number(saved.internId)
            );
            const ownEnrs = enrList.filter(
              (e) => Number(e.intern_id) === Number(saved.internId)
            );
            if (matchedIntern?.domain_status === 'approved' && matchedIntern?.requested_domain) {
              const domMatch = ownEnrs.find(
                (e) =>
                  String(e.class_category || '').toLowerCase() ===
                  String(matchedIntern.requested_domain).toLowerCase()
              );
              if (domMatch) return domMatch.id;
            }
            const newestOwn = [...ownEnrs].sort((a, b) => Number(b.id) - Number(a.id))[0];
            return newestOwn ? newestOwn.id : null;
          }
          if (prev && enrList.some((e) => Number(e.id) === Number(prev))) return prev;
          const preferred =
            enrList.find((e) => Number(e.completed_levels) > 0 && e.status !== 'Completed') ||
            enrList[0];
          return preferred ? preferred.id : null;
        });
        setRewardsData({
          rewards: rewRes.rewards || [],
          catalog: rewRes.catalog || [],
          bonus_claims: rewRes.bonus_claims || [],
          summary: rewRes.summary || {},
          approaching: rewRes.approaching || [],
        });
      }
    } catch (err) {
      setHealth({
        checked: true,
        db_connected: false,
        error: err.message,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    const t1 = setTimeout(() => setIntroState('fading'), 950);
    const t2 = setTimeout(() => setIntroState('done'), 1350);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    const onDocClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleBootstrapDb = async () => {
    setInitializingDb(true);
    try {
      await crmApi.setupDatabase();
      await loadAll();
    } catch (err) {
      alert(`MySQL Setup failed: ${err.message}`);
    } finally {
      setInitializingDb(false);
    }
  };

  const handleNavigate = (tabId) => {
    if (!isAdminMode && ADMIN_ONLY_TABS.has(tabId)) {
      return;
    }
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  };

  const handleLaunchArena = (attemptId) => {
    setSelectedAttemptId(attemptId);
    setActiveTab('arena');
    setMobileMenuOpen(false);
  };

  const handleLaunchStudentTrack = (enrollmentId, levelNumber = null) => {
    setSelectedEnrollmentId(enrollmentId);
    setLaunchLevelTarget(
      !isAdminMode && levelNumber !== null ? { enrollmentId, levelNumber, ts: Date.now() } : null
    );
    setActiveTab('levels');
    setMobileMenuOpen(false);
  };

  const handleLoginStudent = (intern, enrollment, studentCode) => {
    const session = {
      role: 'student',
      loginId: studentCode || toStudentCode(intern.intern_code),
      internId: Number(intern.id),
      enrollmentId: enrollment ? Number(enrollment.id) : null,
      name: intern.full_name,
    };
    try {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // ignore
    }
    setAuthSession(session);
    if (enrollment) {
      setSelectedEnrollmentId(Number(enrollment.id));
    }
    setActiveTab('overview');
    setMobileMenuOpen(false);
  };

  const handleLoginAdmin = (adminId) => {
    const session = {
      role: 'admin',
      loginId: adminId || 'ADM-2026',
      name: 'Arena Admin',
    };
    try {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // ignore
    }
    setAuthSession(session);
    setActiveTab('monitor');
    setMobileMenuOpen(false);
  };

  const handleLogoutPortal = () => {
    try {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
    setAuthSession(null);
    setActiveTab('overview');
    setMobileMenuOpen(false);
    setNotifOpen(false);
  };

  const navItems = isAdminMode ? ADMIN_NAV : PLAYER_NAV;

  const loggedInIntern =
    !isAdminMode && authSession?.internId
      ? interns.find((i) => Number(i.id) === Number(authSession.internId)) || null
      : null;

  const studentOwnedEnrollments =
    !isAdminMode && authSession?.internId
      ? enrollments.filter((e) => Number(e.intern_id) === Number(authSession.internId))
      : enrollments;

  const activePlayer = !isAdminMode
    ? studentOwnedEnrollments.find((e) => Number(e.id) === Number(selectedEnrollmentId)) ||
      (loggedInIntern?.domain_status === 'approved' && loggedInIntern?.requested_domain
        ? studentOwnedEnrollments.find(
            (e) =>
              String(e.class_category || '').toLowerCase() ===
              String(loggedInIntern.requested_domain).toLowerCase()
          )
        : null) ||
      studentOwnedEnrollments[0] ||
      null
    : enrollments.find((e) => Number(e.id) === Number(selectedEnrollmentId)) || enrollments[0] || null;

  const activeInternId = !isAdminMode
    ? authSession?.internId
      ? Number(authSession.internId)
      : null
    : activePlayer
    ? Number(activePlayer.intern_id)
    : null;

  const pendingDomainInterns = interns.filter((i) => i.domain_status === 'pending');

  const scopedHeaderRewards =
    !isAdminMode && activeInternId
      ? (rewardsData.rewards || []).filter((rw) => Number(rw.intern_id) === activeInternId)
      : rewardsData.rewards || [];

  const notifications = useMemo(() => {
    const items = [];
    if (isAdminMode) {
      pendingDomainInterns.slice(0, 4).forEach((stu) => {
        items.push({
          id: `dom-req-${stu.id}-${stu.requested_domain}`,
          title: `Domain Approval Needed`,
          desc: `${stu.full_name} chose "${stu.requested_domain}" — click to accept & unlock 100 levels`,
          badge: 'Domain',
          badgeClass: 'badge-amber',
          onClick: () => handleNavigate('interns'),
        });
      });
    } else if (loggedInIntern) {
      if (loggedInIntern.domain_status === 'not_selected' || loggedInIntern.domain_status === 'rejected') {
        items.push({
          id: `choose-dom-${loggedInIntern.id}-${loggedInIntern.domain_status}`,
          title: 'Choose Your Domain Course',
          desc: 'Pick Java, MERN Stack, Data Science, AI, React.js, Python, ML, DevOps, or Web Dev.',
          badge: 'Action',
          badgeClass: 'badge-cyan',
          onClick: () => handleNavigate('domain'),
        });
      } else if (loggedInIntern.domain_status === 'pending') {
        items.push({
          id: `pend-dom-${loggedInIntern.id}-${loggedInIntern.requested_domain}`,
          title: `Domain Pending Admin Approval`,
          desc: `Requested "${loggedInIntern.requested_domain}". Waiting for Admin approval.`,
          badge: 'Pending',
          badgeClass: 'badge-amber',
          onClick: () => handleNavigate('domain'),
        });
      } else if (loggedInIntern.domain_status === 'approved' && loggedInIntern.requested_domain) {
        items.push({
          id: `app-dom-${loggedInIntern.id}-${loggedInIntern.requested_domain}`,
          title: `Domain Approved: ${loggedInIntern.requested_domain}`,
          desc: 'Your 100 domain coding levels are unlocked!',
          badge: 'Approved',
          badgeClass: 'badge-emerald',
          onClick: () => handleNavigate('levels'),
        });
      }
    }
    if (activePlayer && activePlayer.status !== 'Completed') {
      items.push({
        id: `daily-${activePlayer.id}-${activePlayer.current_level}`,
        title: `Level ${activePlayer.current_level} Ready to Play`,
        desc: `${activePlayer.intern_name}: ${activePlayer.current_task_title || 'Open challenge waiting in 100 Levels'}`,
        badge: 'Daily Quest',
        badgeClass: 'badge-cyan',
        onClick: () => handleLaunchStudentTrack(activePlayer.id, Number(activePlayer.current_level) || 1),
      });
    }
    const visibleRewards =
      !isAdminMode && activeInternId
        ? (rewardsData.rewards || []).filter((rw) => Number(rw.intern_id) === activeInternId)
        : rewardsData.rewards || [];
    visibleRewards.slice(0, 3).forEach((rw) => {
      items.push({
        id: `reward-${rw.id}-${rw.status}`,
        title: `Company Reward (${rw.status})`,
        desc: `${rw.intern_name} — ${rw.reward_title} (${rw.reward_code})`,
        badge: 'Reward',
        badgeClass: 'badge-emerald',
        onClick: () => handleNavigate('rewards'),
      });
    });
    const visibleAssigned =
      !isAdminMode && activeInternId
        ? (dashboard?.recent_assigned_tasks || []).filter(
            (t) => Number(t.intern_id) === activeInternId
          )
        : dashboard?.recent_assigned_tasks || [];
    visibleAssigned.slice(0, 3).forEach((t) => {
      items.push({
        id: `assign-${t.id}`,
        title: `Task Assigned: Level ${t.level_number}`,
        desc: `${t.intern_name} · ${t.title} (+${t.points_earned} XP)`,
        badge: 'Assigned',
        badgeClass: 'badge-violet',
        onClick: () => handleLaunchStudentTrack(t.enrollment_id, Number(t.level_number) || 1),
      });
    });
    const visibleActivity =
      !isAdminMode && activeInternId
        ? (dashboard?.recent_level_activity || []).filter(
            (act) => Number(act.intern_id) === activeInternId
          )
        : dashboard?.recent_level_activity || [];
    visibleActivity.slice(0, 2).forEach((act) => {
      items.push({
        id: `cleared-${act.id}`,
        title: `Level ${act.level_number} Cleared!`,
        desc: `${act.intern_name} earned +${act.points_earned} XP`,
        badge: 'XP',
        badgeClass: 'badge-amber',
        onClick: () => handleNavigate('leaderboard'),
      });
    });
    return items;
  }, [activePlayer, activeInternId, isAdminMode, rewardsData.rewards, dashboard?.recent_assigned_tasks, dashboard?.recent_level_activity]);

  const unreadCount = notifications.filter((n) => !readNotifIds.includes(n.id)).length;

  const markAllNotificationsRead = () => {
    setReadNotifIds(notifications.map((n) => n.id));
  };

  const activeCrmMeta = ADMIN_SECTION_META[activeTab] || ADMIN_SECTION_META.monitor;

  const renderIntroSplash = () =>
    introState !== 'done' && (
      <div className={`intro-splash ${introState === 'fading' ? 'fading' : ''}`}>
        <div className="intro-splash-inner">
          <div className="intro-emblem font-gaming">
            <Gamepad2 size={36} />
          </div>
          <div className="font-gaming" style={{ fontSize: 30, fontWeight: 800, letterSpacing: '0.04em' }}>
            <span style={{ color: '#ffffff' }}>Code</span>
            <span
              style={{
                background: 'linear-gradient(90deg, #a855f7, #ec4899)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Verse
            </span>
          </div>
          <div style={{ fontSize: 12, color: '#22d3ee', letterSpacing: '0.16em', fontWeight: 700 }}>
            INITIALIZING CODING ESCAPE ROOM...
          </div>
          <div className="intro-loader-bar">
            <div className="intro-loader-fill" />
          </div>
        </div>
      </div>
    );

  const renderNotificationsBell = () =>
    authSession && (
      <div ref={notifRef} style={{ position: 'relative' }}>
        <button
          type="button"
          className="btn btn-sm"
          style={{ position: 'relative', padding: '7px 9px' }}
          onClick={() => setNotifOpen((o) => !o)}
          title="Notifications & Alerts"
          aria-label="Open notifications"
        >
          <Bell size={15} />
          {unreadCount > 0 && (
            <span
              style={{
                position: 'absolute',
                top: -5,
                right: -5,
                minWidth: 17,
                height: 17,
                padding: '0 4px',
                borderRadius: '999px',
                background: 'linear-gradient(135deg, #ec4899, #f43f5e)',
                color: '#fff',
                fontSize: 9.5,
                fontWeight: 700,
                display: 'grid',
                placeItems: 'center',
                boxShadow: '0 0 10px rgba(236, 72, 153, 0.7)',
              }}
            >
              {unreadCount}
            </span>
          )}
        </button>

        {notifOpen && (
          <div
            style={{
              position: 'absolute',
              right: 0,
              top: 'calc(100% + 10px)',
              width: 340,
              maxWidth: 'calc(100vw - 28px)',
              zIndex: 80,
              background: 'rgba(13, 16, 34, 0.98)',
              border: '1px solid rgba(139, 92, 246, 0.45)',
              borderRadius: 15,
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.75)',
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Bell size={14} color="#d946ef" /> Arena Notifications
              </strong>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#22d3ee',
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ padding: '3px 6px' }}
                  onClick={() => setNotifOpen(false)}
                >
                  <X size={12} />
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: 320, overflowY: 'auto' }}>
              {notifications.map((n) => {
                const isRead = readNotifIds.includes(n.id);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      setReadNotifIds((prev) => (prev.includes(n.id) ? prev : [...prev, n.id]));
                      setNotifOpen(false);
                      n.onClick();
                    }}
                    style={{
                      textAlign: 'left',
                      padding: '10px 11px',
                      borderRadius: 11,
                      border: isRead
                        ? '1px solid rgba(139, 92, 246, 0.14)'
                        : '1px solid rgba(217, 70, 239, 0.45)',
                      background: isRead
                        ? 'rgba(24, 28, 53, 0.5)'
                        : 'rgba(124, 58, 237, 0.16)',
                      color: '#f8fafc',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 700 }}>{n.title}</span>
                      <span className={`badge ${n.badgeClass}`} style={{ fontSize: 9.5, padding: '2px 7px' }}>
                        {n.badge}
                      </span>
                    </div>
                    <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                      {n.desc}
                    </span>
                  </button>
                );
              })}
              {notifications.length === 0 && (
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', padding: 12, textAlign: 'center' }}>
                  You are all caught up!
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );

  const renderDbErrorBanner = () =>
    health.checked && !health.db_connected && (
      <div
        className="card"
        style={{
          borderColor: 'rgba(245, 158, 11, 0.45)',
          background: 'rgba(245, 158, 11, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <AlertTriangle size={20} color="#fbbf24" style={{ marginTop: 2 }} />
          <div>
            <strong style={{ fontSize: 14 }}>
              PHP API or MySQL (`internship_crm`) is not ready yet
            </strong>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4 }}>
              Make sure MySQL is running (XAMPP) and PHP server is started on port 8000.{' '}
              {health.error ? `Detail: ${health.error}` : ''}
            </div>
          </div>
        </div>
        <button
          className="btn btn-amber btn-sm"
          onClick={handleBootstrapDb}
          disabled={initializingDb}
        >
          <Database size={14} />
          {initializingDb ? 'Initializing...' : 'Initialize MySQL Schema & Seed'}
        </button>
      </div>
    );

  const renderPortalRoutes = () =>
    !authSession ? (
      <div key="portal-gateway" className="view-transition">
        <PortalAuthView
          initialPortal={initialPortal}
          interns={interns}
          enrollments={enrollments}
          onLoginStudent={handleLoginStudent}
          onLoginAdmin={handleLoginAdmin}
          loading={loading}
        />
      </div>
    ) : (
      <div key={`${authSession.role}-${activeTab}`} className="view-transition">
        {isAdminMode && activeTab === 'monitor' && (
          <AdminMonitorView
            dashboard={dashboard}
            interns={interns}
            classes={classes}
            enrollments={enrollments}
            rewardsData={rewardsData}
            onInspectStudentTrack={handleLaunchStudentTrack}
            onNavigate={handleNavigate}
            onRefreshAll={loadAll}
          />
        )}

        {!isAdminMode && activeTab === 'overview' && (
          <OverviewView
            dashboard={dashboard}
            enrollments={studentOwnedEnrollments}
            allEnrollments={enrollments}
            activeIntern={loggedInIntern}
            classes={classes}
            rooms={rooms}
            authSession={authSession}
            selectedEnrollmentId={selectedEnrollmentId}
            onSelectEnrollment={setSelectedEnrollmentId}
            onNavigate={handleNavigate}
            onLaunchArena={handleLaunchArena}
            onLaunchStudentTrack={handleLaunchStudentTrack}
          />
        )}
        {!isAdminMode && activeTab === 'domain' && (
          <StudentDomainView
            activeIntern={loggedInIntern}
            enrollments={studentOwnedEnrollments}
            onNavigate={handleNavigate}
            onLaunchStudentTrack={handleLaunchStudentTrack}
            onRefreshAll={loadAll}
          />
        )}
        {activeTab === 'levels' && (
          <StudentLevelsView
            enrollments={isAdminMode ? enrollments : studentOwnedEnrollments}
            activeIntern={loggedInIntern}
            selectedEnrollmentId={selectedEnrollmentId}
            launchLevelTarget={launchLevelTarget}
            onClearLaunchTarget={() => setLaunchLevelTarget(null)}
            onSelectEnrollment={setSelectedEnrollmentId}
            onNavigate={handleNavigate}
            onRefreshAll={loadAll}
            isAdminMode={isAdminMode}
          />
        )}
        {activeTab === 'leaderboard' && (
          <LeaderboardsView
            interns={interns}
            enrollments={enrollments}
            dashboard={dashboard}
            currentInternId={activeInternId}
            onLaunchStudentTrack={handleLaunchStudentTrack}
            onNavigate={handleNavigate}
            isAdminMode={isAdminMode}
          />
        )}
        {activeTab === 'rewards' && (
          <CompanyRewardsView
            rewardsData={rewardsData}
            enrollments={isAdminMode ? enrollments : studentOwnedEnrollments}
            activeIntern={loggedInIntern}
            attempts={attempts}
            selectedEnrollmentId={selectedEnrollmentId}
            onSelectEnrollment={setSelectedEnrollmentId}
            onLaunchStudentTrack={handleLaunchStudentTrack}
            onRefreshAll={loadAll}
            isAdminMode={isAdminMode}
          />
        )}
        {activeTab === 'profile' && (
          <ProfileView
            interns={interns}
            enrollments={isAdminMode ? enrollments : studentOwnedEnrollments}
            activeIntern={loggedInIntern}
            attempts={attempts}
            dashboard={dashboard}
            selectedEnrollmentId={selectedEnrollmentId}
            onSelectEnrollment={setSelectedEnrollmentId}
            onLaunchStudentTrack={handleLaunchStudentTrack}
            onRefreshAll={loadAll}
            isAdminMode={isAdminMode}
          />
        )}
        {isAdminMode && activeTab === 'classes' && (
          <AdminClassesView
            classes={classes}
            interns={interns}
            onLaunchStudentTrack={handleLaunchStudentTrack}
            onRefreshAll={loadAll}
          />
        )}
        {isAdminMode && activeTab === 'interns' && (
          <InternsDirectoryView
            interns={interns}
            classes={classes}
            enrollments={enrollments}
            onLaunchStudentTrack={handleLaunchStudentTrack}
            onRefreshAll={loadAll}
          />
        )}
      </div>
    );

  const renderFooter = (label) => (
    <footer
      style={{
        marginTop: 14,
        paddingTop: 14,
        borderTop: '1px solid rgba(139, 92, 246, 0.14)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 10,
        fontSize: 12,
        color: 'var(--text-muted)',
      }}
    >
      <span>{label}</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span className={`badge ${health.db_connected ? 'badge-emerald' : 'badge-rose'}`} style={{ fontSize: 10.5 }}>
          <Database size={11} /> {health.db_connected ? 'Server Online' : 'Offline'}
        </span>
      </div>
    </footer>
  );

  if (authSession && isAdminMode) {
    return (
      <div className="crm-admin-shell">
        {renderIntroSplash()}
        <div
          className={`crm-sidebar-backdrop ${mobileMenuOpen ? 'open' : ''}`}
          onClick={() => setMobileMenuOpen(false)}
        />

        <aside className={`crm-sidebar ${mobileMenuOpen ? 'open' : ''}`} aria-label="Admin CRM Sidebar">
          <div>
            <div className="crm-sidebar-brand" onClick={() => handleNavigate('monitor')}>
              <div className="brand-logo font-gaming">
                <ShieldCheck size={19} />
              </div>
              <div>
                <div className="brand-title font-gaming" style={{ fontSize: 15 }}>
                  <span>Code</span>
                  <span style={{ color: '#c084fc' }}>Verse</span>
                  <span style={{ color: '#22d3ee', fontSize: 11, marginLeft: 5 }}>CRM</span>
                </div>
                <div className="brand-subtitle" style={{ color: '#fbbf24', fontSize: 10 }}>
                  Admin Control Center · {authSession.loginId}
                </div>
              </div>
            </div>

            <div className="crm-sidebar-section-label">Admin CRM Workspace</div>
            <nav className="crm-sidebar-nav" aria-label="Admin CRM Navigation">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`crm-nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => handleNavigate(item.id)}
                  >
                    <span className="crm-nav-item-left">
                      <Icon size={16} />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'rewards' && scopedHeaderRewards.length > 0 && (
                      <span className="nav-badge font-mono">{scopedHeaderRewards.length}</span>
                    )}
                    {item.id === 'interns' && pendingDomainInterns.length > 0 && (
                      <span className="nav-badge font-mono" style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}>
                        {pendingDomainInterns.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="crm-sidebar-footer">
            <button
              type="button"
              className="btn btn-sm btn-danger"
              style={{ width: '100%', justifyContent: 'center' }}
              onClick={handleLogoutPortal}
              title="Logout / Switch Portal"
            >
              <LogOut size={14} />
              <span>Logout Admin</span>
            </button>
          </div>
        </aside>

        <div className="crm-main-area">
          <header className="crm-topbar">
            <div className="crm-topbar-left">
              <button
                type="button"
                className="crm-sidebar-toggle"
                onClick={() => setMobileMenuOpen((o) => !o)}
                aria-label="Toggle CRM sidebar"
              >
                {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
              <div style={{ minWidth: 0 }}>
                <div
                  className="font-gaming"
                  style={{
                    fontSize: 15,
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {activeCrmMeta.title}
                </div>
                <div
                  className="hide-xs"
                  style={{
                    fontSize: 11.5,
                    color: 'var(--text-secondary)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {activeCrmMeta.subtitle}
                </div>
              </div>
            </div>

            <div className="header-right">
              {renderNotificationsBell()}
              <div
                className="player-chip"
                onClick={() => handleNavigate('monitor')}
                title="Admin CRM Monitor"
                style={{ borderColor: 'rgba(245, 158, 11, 0.5)' }}
              >
                <div
                  className="avatar-circle"
                  style={{
                    width: 28,
                    height: 28,
                    fontSize: 11,
                    background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                    border: '1.5px solid #fde047',
                    color: '#090b16',
                  }}
                >
                  <ShieldCheck size={14} />
                </div>
                <div style={{ lineHeight: 1.2 }}>
                  <div style={{ fontSize: 12, fontWeight: 700 }}>Admin CRM</div>
                  <div style={{ fontSize: 10, color: '#fbbf24' }} className="font-mono">
                    ID: {authSession.loginId}
                  </div>
                </div>
              </div>
              <button className="btn btn-sm" onClick={loadAll} disabled={loading} title="Sync Server">
                <RefreshCw size={14} />
              </button>
            </div>
          </header>

          <main className="crm-content-body">
            {renderDbErrorBanner()}
            {renderPortalRoutes()}
            {renderFooter('CodeVerse CRM · Admin Intern Management Console')}
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="gaming-website">
      {/* Intro / Loading Animation Splash */}
      {renderIntroSplash()}

      {/* Top Esports Gaming Website Header */}
      <header className="site-header">
        <div className="site-header-inner">
          <div
            className="brand-box"
            onClick={() => authSession && handleNavigate(isAdminMode ? 'monitor' : 'overview')}
          >
            <div className="brand-logo font-gaming">
              <Gamepad2 size={20} />
            </div>
            <div>
              <div className="brand-title font-gaming" style={{ fontSize: 15 }}>
                <span>Code</span>
                <span style={{ color: '#c084fc' }}>Verse</span>
              </div>
              <div className="brand-subtitle" style={{ color: '#9ca3af', fontSize: 10 }}>
                {!authSession
                  ? 'Coding Escape Room · Intern Gateway'
                  : 'Coding Escape Room · Intern Arena'}
              </div>
            </div>
          </div>

          {authSession && (
            <nav className="site-nav" aria-label="Primary Gaming Navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    className={`site-nav-btn ${isActive ? 'active' : ''}`}
                    onClick={() => handleNavigate(item.id)}
                  >
                    <Icon size={15} />
                    <span>{item.label}</span>
                    {item.id === 'rewards' && scopedHeaderRewards.length > 0 && (
                      <span className="nav-badge font-mono">{scopedHeaderRewards.length}</span>
                    )}
                    {item.id === 'domain' && loggedInIntern && loggedInIntern.domain_status !== 'approved' && (
                      <span className="nav-badge font-mono" style={{ background: 'linear-gradient(135deg, #06b6d4, #8b5cf6)' }}>
                        !
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          <div className="header-right">
            {renderNotificationsBell()}

            {authSession && !isAdminMode && (activePlayer || loggedInIntern) && (
              <div
                className="player-chip"
                onClick={() => handleNavigate('profile')}
                title="Open Student Profile"
              >
                <div
                  className="avatar-circle"
                  style={{
                    width: 28,
                    height: 28,
                    fontSize: 10.5,
                    background:
                      activePlayer?.avatar_color ||
                      loggedInIntern?.avatar_color ||
                      'linear-gradient(135deg, #8b5cf6, #d946ef)',
                    border: '1.5px solid #22d3ee',
                  }}
                >
                  {getInitials(activePlayer?.intern_name || loggedInIntern?.full_name || authSession.name)}
                </div>
                <div style={{ lineHeight: 1.2 }}>
                  <div style={{ fontSize: 12, fontWeight: 700 }}>
                    {activePlayer?.intern_name || loggedInIntern?.full_name || authSession.name}
                  </div>
                  <div style={{ fontSize: 10, color: '#9ca3af' }}>
                    <span className="font-mono" style={{ color: '#22d3ee' }}>
                      {authSession.loginId}
                    </span>{' '}
                    · Lv.{activePlayer?.current_level || 1}
                  </div>
                </div>
              </div>
            )}

            {!authSession && (
              <span className="badge badge-violet font-mono" style={{ fontSize: 10.5 }}>
                <UserCheck size={12} /> Role Login Required
              </span>
            )}

            <button className="btn btn-sm" onClick={loadAll} disabled={loading} title="Sync Server">
              <RefreshCw size={14} />
            </button>

            {authSession && (
              <button
                type="button"
                className="btn btn-sm btn-danger"
                onClick={handleLogoutPortal}
                title="Logout / Switch Portal"
              >
                <LogOut size={14} />
                <span className="hide-xs">Logout</span>
              </button>
            )}

            {authSession && (
              <button
                className="mobile-menu-btn"
                onClick={() => setMobileMenuOpen((o) => !o)}
                aria-label="Toggle mobile menu"
              >
                {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {authSession && mobileMenuOpen && (
        <div className="mobile-drawer">
          <div className="nav-section-label" style={{ color: '#22d3ee' }}>
            {`Student Portal (${authSession.loginId})`}
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                className={`site-nav-btn ${isActive ? 'active' : ''}`}
                style={{ width: '100%', justifyContent: 'flex-start' }}
                onClick={() => handleNavigate(item.id)}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main Centered Gaming Website Canvas */}
      <main className="page-content">
        {renderDbErrorBanner()}
        {renderPortalRoutes()}
        {renderFooter('Coding Escape Room · Software Company Intern Platform')}
      </main>
    </div>
  );
}
