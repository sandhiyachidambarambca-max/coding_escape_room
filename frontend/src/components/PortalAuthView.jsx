import React, { useState } from 'react';
import {
  ShieldCheck,
  UserCheck,
  KeyRound,
  ArrowRight,
  Gamepad2,
  Sparkles,
  Users,
  Lock,
  AlertCircle,
  Trophy,
  CheckCircle2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { getInitials } from '../utils/format';

const ENV_ADMIN_ID = (import.meta.env.VITE_ADMIN_ID || 'admin').toLowerCase();
const ENV_ADMIN_PASS = import.meta.env.VITE_ADMIN_PASS || '1234';
const ENV_STUDENT_PASS = import.meta.env.VITE_STUDENT_DEFAULT_PASS || '1234';

export const ADMIN_SIMPLE_IDS = Array.from(new Set([ENV_ADMIN_ID, 'admin', 'adm-2026', 'adm-01', 'admin1']));
export const ADMIN_SIMPLE_PASSWORDS = Array.from(new Set([ENV_ADMIN_PASS, '1234', 'admin123']));
export const STUDENT_SIMPLE_PASSWORDS = Array.from(new Set([ENV_STUDENT_PASS, '1234', 'student123', 'stu123']));

export function toStudentCode(internCode = '', idx = 0) {
  const m = String(internCode).match(/INT-\d+-0*(\d+)/i);
  if (m) return `stu${m[1]}`;
  return idx >= 0 ? `stu${idx + 1}` : 'stu1';
}

export function resolveInternByLoginId(rawId, interns = []) {
  const q = String(rawId || '').trim().toLowerCase();
  if (!q) return null;

  const stuMatch = q.match(/^(?:student|stu|st|s)-?0*(\d+)$/i);
  if (stuMatch) {
    const targetNum = Number(stuMatch[1]);
    const bySuffix = interns.find((i) => {
      const m = String(i.intern_code || '').match(/(\d+)$/);
      return m && Number(m[1]) === targetNum;
    });
    if (bySuffix) return bySuffix;
    if (interns[targetNum - 1]) return interns[targetNum - 1];
  }

  return (
    interns.find((i) => {
      const code = String(i.intern_code || '').toLowerCase();
      const shortNum = Number(code.split('-').pop());
      return (
        code === q ||
        `stu-2026-${String(shortNum).padStart(2, '0')}` === q ||
        String(i.id) === q ||
        String(i.email || '').toLowerCase() === q
      );
    }) || null
  );
}

export default function PortalAuthView({
  initialPortal = 'student',
  interns = [],
  enrollments = [],
  onLoginStudent,
  onLoginAdmin,
  loading = false,
}) {
  const [portalPage, setPortalPage] = useState(
    initialPortal === 'admin' ? 'admin' : 'student'
  );
  const [studentIdInput, setStudentIdInput] = useState('');
  const [studentPassInput, setStudentPassInput] = useState('');
  const [showStudentPass, setShowStudentPass] = useState(false);

  const [adminIdInput, setAdminIdInput] = useState('');
  const [adminPassInput, setAdminPassInput] = useState('');
  const [showAdminPass, setShowAdminPass] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');

  const switchPortal = (target) => {
    setPortalPage(target);
    setErrorMsg('');
  };

  const handleStudentSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    const idTrimmed = studentIdInput.trim();
    const passTrimmed = studentPassInput.trim();

    if (!idTrimmed || !passTrimmed) {
      setErrorMsg('Please enter both Student ID and Password (e.g. ID: stu2, Pass: 1234).');
      return;
    }

    const matched = resolveInternByLoginId(idTrimmed, interns);
    if (!matched) {
      setErrorMsg(`Invalid Student ID "${idTrimmed}". Try stu1, stu2, or click a quick ID below.`);
      return;
    }

    if (!STUDENT_SIMPLE_PASSWORDS.includes(passTrimmed)) {
      setErrorMsg('Incorrect Student password. Default password is 1234.');
      return;
    }

    const matchedIdx = interns.findIndex((i) => Number(i.id) === Number(matched.id));
    const enrollment =
      enrollments.find((enr) => Number(enr.intern_id) === Number(matched.id)) ||
      enrollments[0] ||
      null;
    onLoginStudent(matched, enrollment, toStudentCode(matched.intern_code, matchedIdx));
  };

  const handleAdminSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    const idTrimmed = adminIdInput.trim().toLowerCase();
    const passTrimmed = adminPassInput.trim();

    if (!idTrimmed || !passTrimmed) {
      setErrorMsg('Please enter both Admin ID and Password (e.g. ID: admin, Pass: 1234).');
      return;
    }

    if (!ADMIN_SIMPLE_IDS.includes(idTrimmed)) {
      setErrorMsg(`Invalid Admin ID "${adminIdInput.trim()}". Use "admin".`);
      return;
    }

    if (!ADMIN_SIMPLE_PASSWORDS.includes(passTrimmed)) {
      setErrorMsg('Incorrect Admin password. Use "1234".');
      return;
    }

    onLoginAdmin(idTrimmed === 'admin' ? 'admin' : adminIdInput.trim());
  };

  const sampleStudents = interns.slice(0, 6);

  return (
    <div className="portal-gateway-wrap">
      <div className="portal-gateway-hero">
        <div className="portal-brand-pill">
          <Gamepad2 size={16} color="#22d3ee" />
          <span className="font-gaming" style={{ fontSize: 12, letterSpacing: '0.08em' }}>
            CODING ESCAPE ROOM · INTERN PORTAL
          </span>
        </div>

        <h1 className="font-gaming portal-main-title">
          Choose Your{' '}
          <span
            style={{
              background: 'linear-gradient(90deg, #22d3ee, #d946ef, #fbbf24)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Portal Login
          </span>
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, margin: 0, maxWidth: 640 }}>
          Software Company Internship <strong>Coding Escape Room</strong> — sign in as a{' '}
          <strong>Student Intern</strong> to clear 100 technical levels &amp; earn Company Rewards,
          or as <strong>Admin</strong> to assign level questions &amp; monitor interns.
        </p>

        {/* Two Separate Portal Switcher Tabs */}
        <div className="portal-role-tabs" role="tablist" aria-label="Portal Login Switcher">
          <button
            type="button"
            role="tab"
            aria-selected={portalPage === 'student'}
            className={`portal-role-tab student ${portalPage === 'student' ? 'active' : ''}`}
            onClick={() => switchPortal('student')}
          >
            <UserCheck size={17} />
            <span>Student Login Page</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={portalPage === 'admin'}
            className={`portal-role-tab admin ${portalPage === 'admin' ? 'active' : ''}`}
            onClick={() => switchPortal('admin')}
          >
            <ShieldCheck size={17} />
            <span>Admin Login Page</span>
          </button>
        </div>
      </div>

      {/* Dedicated Single-Page View per Role */}
      <div key={portalPage} className="portal-stage view-transition">
        {portalPage === 'student' ? (
          <div className="portal-card portal-card-student">
            <div className="portal-card-left">
              <div className="portal-icon-orb student">
                <UserCheck size={28} />
              </div>
              <span className="badge badge-cyan font-mono">INTERN PORTAL · 100 LEVELS</span>
              <h2 className="font-gaming" style={{ fontSize: 22, color: '#ffffff' }}>
                Student Intern Login
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.6, margin: 0 }}>
                Sign in with your assigned <strong>Intern Student ID</strong> (like{' '}
                <code style={{ color: '#22d3ee' }}>stu1</code>,{' '}
                <code style={{ color: '#22d3ee' }}>stu2</code>) and password{' '}
                <code style={{ color: '#22d3ee' }}>1234</code> to enter the Coding Escape Room.
              </p>

              <div className="portal-perks-list">
                <div>
                  <CheckCircle2 size={14} color="#22d3ee" />
                  <span>Arena Home &amp; 100 Levels Map</span>
                </div>
                <div>
                  <CheckCircle2 size={14} color="#22d3ee" />
                  <span>Leaderboard &amp; Live Rankings</span>
                </div>
                <div>
                  <CheckCircle2 size={14} color="#22d3ee" />
                  <span>Rewards Vault &amp; Profile</span>
                </div>
              </div>
            </div>

            <div className="portal-card-right">
              <form onSubmit={handleStudentSubmit} className="portal-form">
                <div>
                  <label className="field-label" htmlFor="student-login-id">
                    Student ID
                  </label>
                  <div className="portal-input-wrap">
                    <UserCheck size={16} color="#22d3ee" />
                    <input
                      id="student-login-id"
                      type="text"
                      className="input font-mono"
                      style={{ paddingLeft: 38 }}
                      placeholder="e.g. stu1 or stu2"
                      value={studentIdInput}
                      onChange={(e) => setStudentIdInput(e.target.value)}
                      autoFocus
                    />
                  </div>
                </div>

                <div>
                  <label className="field-label" htmlFor="student-login-pass">
                    Password
                  </label>
                  <div className="portal-input-wrap">
                    <KeyRound size={16} color="#22d3ee" />
                    <input
                      id="student-login-pass"
                      type={showStudentPass ? 'text' : 'password'}
                      className="input font-mono"
                      style={{ paddingLeft: 38, paddingRight: 38 }}
                      placeholder="Enter password (1234)"
                      value={studentPassInput}
                      onChange={(e) => setStudentPassInput(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowStudentPass((s) => !s)}
                      aria-label="Toggle password visibility"
                      style={{
                        position: 'absolute',
                        right: 10,
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        display: 'grid',
                        placeItems: 'center',
                        padding: 4,
                      }}
                    >
                      {showStudentPass ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <div className="portal-error-box">
                    <AlertCircle size={15} />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '12px 18px', fontSize: 14 }}
                  disabled={loading}
                >
                  <span>Login to Student Arena</span>
                  <ArrowRight size={16} />
                </button>
              </form>

              <div className="portal-quick-ids">
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Users size={13} color="#a855f7" /> Quick Fill (Password: <strong style={{ color: '#22d3ee' }}>1234</strong>):
                </div>
                <div className="portal-id-chips">
                  {sampleStudents.map((s, idx) => {
                    const simpleId = toStudentCode(s.intern_code, idx);
                    const enr = enrollments.find((e) => Number(e.intern_id) === Number(s.id));
                    return (
                      <button
                        key={s.id}
                        type="button"
                        className={`portal-id-chip ${studentIdInput.toLowerCase() === simpleId ? 'selected' : ''}`}
                        onClick={() => {
                          setStudentIdInput(simpleId);
                          setStudentPassInput('1234');
                          setErrorMsg('');
                        }}
                      >
                        <span
                          className="avatar-circle"
                          style={{
                            width: 24,
                            height: 24,
                            fontSize: 9.5,
                            background: s.avatar_color || '#8b5cf6',
                          }}
                        >
                          {getInitials(s.full_name)}
                        </span>
                        <span style={{ textAlign: 'left', lineHeight: 1.2 }}>
                          <strong className="font-mono" style={{ fontSize: 11.5, color: '#22d3ee', display: 'block' }}>
                            ID: {simpleId}
                          </strong>
                          <span style={{ fontSize: 11, color: '#e2e8f0' }}>
                            {s.full_name} {enr ? `· Lv.${enr.current_level}` : ''}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="portal-card portal-card-admin">
            <div className="portal-card-left">
              <div className="portal-icon-orb admin">
                <ShieldCheck size={28} />
              </div>
              <span className="badge badge-amber font-mono">ADMIN PORTAL</span>
              <h2 className="font-gaming" style={{ fontSize: 22, color: '#ffffff' }}>
                Admin Login
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.6, margin: 0 }}>
                Sign in with Admin ID <code style={{ color: '#fbbf24' }}>admin</code> and password{' '}
                <code style={{ color: '#fbbf24' }}>1234</code> to manage 100-level programs,
                students, boss quests, and rewards.
              </p>

              <div className="portal-perks-list">
                <div>
                  <Sparkles size={14} color="#fbbf24" />
                  <span>Create Classes &amp; 100 Level Tasks</span>
                </div>
                <div>
                  <Sparkles size={14} color="#fbbf24" />
                  <span>Manage Students &amp; Assignments</span>
                </div>
                <div>
                  <Trophy size={14} color="#fbbf24" />
                  <span>Approve &amp; Issue Company Rewards</span>
                </div>
              </div>
            </div>

            <div className="portal-card-right">
              <form onSubmit={handleAdminSubmit} className="portal-form">
                <div>
                  <label className="field-label" htmlFor="admin-login-id">
                    Admin ID
                  </label>
                  <div className="portal-input-wrap">
                    <ShieldCheck size={16} color="#fbbf24" />
                    <input
                      id="admin-login-id"
                      type="text"
                      className="input font-mono"
                      style={{ paddingLeft: 38 }}
                      placeholder="Enter admin ID (admin)"
                      value={adminIdInput}
                      onChange={(e) => setAdminIdInput(e.target.value)}
                      autoFocus
                    />
                  </div>
                </div>

                <div>
                  <label className="field-label" htmlFor="admin-login-pass">
                    Password
                  </label>
                  <div className="portal-input-wrap">
                    <Lock size={16} color="#fbbf24" />
                    <input
                      id="admin-login-pass"
                      type={showAdminPass ? 'text' : 'password'}
                      className="input font-mono"
                      style={{ paddingLeft: 38, paddingRight: 38 }}
                      placeholder="Enter password (1234)"
                      value={adminPassInput}
                      onChange={(e) => setAdminPassInput(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminPass((s) => !s)}
                      aria-label="Toggle password visibility"
                      style={{
                        position: 'absolute',
                        right: 10,
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        display: 'grid',
                        placeItems: 'center',
                        padding: 4,
                      }}
                    >
                      {showAdminPass ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <div className="portal-error-box">
                    <AlertCircle size={15} />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="btn btn-amber"
                  style={{
                    width: '100%',
                    padding: '12px 18px',
                    fontSize: 14,
                    fontWeight: 700,
                    background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                    color: '#090b16',
                    borderColor: 'rgba(251, 191, 36, 0.8)',
                  }}
                >
                  <span>Login to Admin Portal</span>
                  <ArrowRight size={16} />
                </button>
              </form>

              <div className="portal-quick-ids">
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                  Quick Fill Admin Login:
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`portal-id-chip ${adminIdInput.toLowerCase() === 'admin' ? 'selected' : ''}`}
                    onClick={() => {
                      setAdminIdInput('admin');
                      setAdminPassInput('1234');
                      setErrorMsg('');
                    }}
                  >
                    <ShieldCheck size={14} color="#fbbf24" />
                    <span className="font-mono" style={{ fontSize: 12, color: '#fbbf24' }}>
                      ID: <strong>admin</strong> · Pass: <strong>1234</strong>
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
