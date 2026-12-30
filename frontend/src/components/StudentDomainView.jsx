import React, { useEffect, useState } from 'react';
import {
  Layers,
  CheckCircle2,
  Clock,
  XCircle,
  Send,
  Gamepad2,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Code2,
  Lock,
} from 'lucide-react';
import { crmApi } from '../api/client';

function formatChangeCountdown(totalSeconds) {
  const s = Math.max(0, Number(totalSeconds) || 0);
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (days > 0) {
    return `${days}d ${hours}h ${mins}m`;
  }
  return `${hours}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export const DOMAIN_COURSES = [
  {
    name: 'Java',
    accent: '#f59e0b',
    tagline: 'Core Java, OOP, Collections, Streams, JDBC & Spring Boot Escape Locks',
    tiers: 'Foundations -> OOP & Maps -> Streams & Spring REST -> Concurrency & JVM',
  },
  {
    name: 'MERN Stack',
    accent: '#10b981',
    tagline: 'MongoDB, Express.js, React UI, Node API & JWT Authentication Locks',
    tiers: 'Express & React Hooks -> Mongo Queries -> JWT & Aggregation -> Indexing & Scale',
  },
  {
    name: 'Data Science',
    accent: '#06b6d4',
    tagline: 'Pandas DataFrames, NumPy Vectorization, EDA Statistics & Parquet Pipelines',
    tiers: 'CSV & NumPy -> GroupBy & Correlation -> Merges & Outliers -> Statistical Tests',
  },
  {
    name: 'AI',
    accent: '#d946ef',
    tagline: 'LLMs, Embeddings, RAG Retrieval, Attention & Agentic Tool Calling',
    tiers: 'Prompts & ReLU -> RAG & Cosine -> Transformers & LoRA -> KV Cache & RLHF',
  },
  {
    name: 'React.js',
    accent: '#22d3ee',
    tagline: 'Hooks, Reconciliation, Context, Memoization, Suspense & Concurrent UI',
    tiers: 'useState & Keys -> Refs & Events -> useMemo & AbortController -> Lazy & Transitions',
  },
  {
    name: 'Python',
    accent: '#3b82f6',
    tagline: 'Pythonic Syntax, Comprehensions, Generators, Decorators, Asyncio & FastAPI',
    tiers: 'Functions & Dicts -> Context & Classes -> Generators & venv -> Async & Pydantic',
  },
  {
    name: 'Machine Learning',
    accent: '#a855f7',
    tagline: 'Scikit-Learn Pipelines, Scaling, Regularization, Ensembles & Model Deployment',
    tiers: 'Splits & Fit/Predict -> Scaling & Overfitting -> Random Forest & PCA -> XGBoost & ONNX',
  },
  {
    name: 'DevOps',
    accent: '#ec4899',
    tagline: 'Docker Containers, Kubernetes Pods, Nginx Proxy, CI/CD & Terraform IaC',
    tiers: 'Dockerfile & Linux -> Compose & K8s -> Terraform & Blue-Green -> Metrics & Rollouts',
  },
  {
    name: 'Web Development',
    accent: '#34d399',
    tagline: 'HTML5 Semantics, Flexbox & Grid, Fetch APIs, XSS Security & Web Vitals',
    tiers: 'HTML5 & DOM -> CSS Grid & Fetch -> XSS & CORS Guards -> Caching & Service Workers',
  },
];

export default function StudentDomainView({
  activeIntern,
  enrollments = [],
  onNavigate,
  onLaunchStudentTrack,
  onRefreshAll,
}) {
  const initialDomain =
    activeIntern?.requested_domain &&
    DOMAIN_COURSES.some((d) => d.name.toLowerCase() === String(activeIntern.requested_domain).toLowerCase())
      ? DOMAIN_COURSES.find(
          (d) => d.name.toLowerCase() === String(activeIntern.requested_domain).toLowerCase()
        ).name
      : 'Java';

  const [selectedDomain, setSelectedDomain] = useState(initialDomain);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(
    activeIntern?.domain_change_seconds_left !== null &&
      activeIntern?.domain_change_seconds_left !== undefined
      ? Number(activeIntern.domain_change_seconds_left)
      : null
  );

  useEffect(() => {
    if (activeIntern?.requested_domain) {
      const matched = DOMAIN_COURSES.find(
        (d) => d.name.toLowerCase() === String(activeIntern.requested_domain).toLowerCase()
      );
      if (matched) setSelectedDomain(matched.name);
    }
  }, [activeIntern?.requested_domain]);

  useEffect(() => {
    if (
      activeIntern?.domain_change_seconds_left !== null &&
      activeIntern?.domain_change_seconds_left !== undefined
    ) {
      setSecondsLeft(Number(activeIntern.domain_change_seconds_left));
    } else {
      setSecondsLeft(null);
    }
  }, [activeIntern?.domain_change_seconds_left, activeIntern?.id]);

  useEffect(() => {
    if (secondsLeft === null || secondsLeft <= 0) return undefined;
    const t = setInterval(() => {
      setSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [secondsLeft !== null && secondsLeft > 0]);

  const domainStatus = activeIntern?.domain_status || 'not_selected';
  const requestedDomain = activeIntern?.requested_domain || '';
  const hasFirstChoice = Boolean(activeIntern?.first_domain_chosen_at);
  const isChangeLocked =
    hasFirstChoice &&
    (secondsLeft !== null ? secondsLeft <= 0 : Number(activeIntern?.can_change_domain) === 0);
  const selectedMeta =
    DOMAIN_COURSES.find((d) => d.name === selectedDomain) || DOMAIN_COURSES[0];

  const matchingEnrollment =
    enrollments.find(
      (e) =>
        requestedDomain &&
        String(e.class_category || '').toLowerCase() === requestedDomain.toLowerCase()
    ) ||
    enrollments[0] ||
    null;

  const handleSubmitDomain = async (e) => {
    e.preventDefault();
    if (!activeIntern?.id || !selectedDomain || isChangeLocked) return;
    setSubmitting(true);
    setErrorMsg('');
    setMessage('');
    try {
      const res = await crmApi.requestInternDomain(activeIntern.id, selectedDomain);
      setMessage(
        res?.message ||
          `Domain "${selectedDomain}" submitted! Waiting for Admin approval to unlock 100 levels.`
      );
      await onRefreshAll();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!activeIntern) {
    return (
      <div className="card">
        <div className="empty-state">
          No active student account found. Please log in with a valid Student ID.
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Domain Hero & Live Approval Status */}
      <div
        className="card"
        style={{
          background:
            'linear-gradient(135deg, rgba(168, 85, 247, 0.16) 0%, rgba(17, 20, 38, 0.96) 55%, rgba(34, 211, 238, 0.12) 100%)',
          borderColor: 'rgba(168, 85, 247, 0.38)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <span className="badge badge-cyan font-mono" style={{ marginBottom: 8 }}>
            <Layers size={12} /> STUDENT DOMAIN SELECTION · 100 CODING LEVELS
          </span>
          <h2 className="font-gaming" style={{ fontSize: 22, color: '#ffffff' }}>
            Choose Your Specialization Domain
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: '6px 0 0', maxWidth: 680 }}>
            Select your preferred engineering course from the dropdown below. Your request appears in
            the <strong>Admin Portal</strong>; once Admin accepts it, <strong>100 Escape Room Levels</strong>{' '}
            tailored specifically to your chosen domain will unlock automatically!
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {domainStatus === 'approved' && (
            <span className="badge badge-emerald" style={{ padding: '8px 14px', fontSize: 12.5 }}>
              <CheckCircle2 size={15} /> Approved: {requestedDomain || activeIntern.track}
            </span>
          )}
          {domainStatus === 'pending' && (
            <span className="badge badge-amber" style={{ padding: '8px 14px', fontSize: 12.5 }}>
              <Clock size={15} /> Pending Approval: {requestedDomain}
            </span>
          )}
          {domainStatus === 'rejected' && (
            <span className="badge badge-rose" style={{ padding: '8px 14px', fontSize: 12.5 }}>
              <XCircle size={15} /> Rejected: {requestedDomain} (Choose New)
            </span>
          )}
          {domainStatus === 'not_selected' && (
            <span className="badge badge-violet" style={{ padding: '8px 14px', fontSize: 12.5 }}>
              <Sparkles size={15} /> Not Selected Yet
            </span>
          )}
        </div>
      </div>

      {/* Approved Quick Play Banner */}
      {domainStatus === 'approved' && matchingEnrollment && (
        <div
          className="card"
          style={{
            borderColor: 'rgba(16, 185, 129, 0.5)',
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.14), rgba(14, 18, 36, 0.96))',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 14,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <ShieldCheck size={17} color="#34d399" />
              <strong style={{ fontSize: 15, color: '#34d399' }}>
                Domain Approved by Admin — Ready to Play!
              </strong>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Active Track: <strong style={{ color: '#fff' }}>{matchingEnrollment.class_title}</strong> ({matchingEnrollment.completed_levels}/{matchingEnrollment.total_levels} Levels Cleared · Currently at Level {matchingEnrollment.current_level})
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              onLaunchStudentTrack
                ? onLaunchStudentTrack(matchingEnrollment.id, Number(matchingEnrollment.current_level) || 1)
                : onNavigate('levels')
            }
          >
            <Gamepad2 size={16} /> Play {requestedDomain || activeIntern.track} Levels <ArrowRight size={15} />
          </button>
        </div>
      )}

      {domainStatus === 'pending' && (
        <div
          className="card"
          style={{
            borderColor: 'rgba(245, 158, 11, 0.5)',
            background: 'rgba(245, 158, 11, 0.09)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <Clock size={20} color="#fbbf24" />
          <div>
            <strong style={{ fontSize: 14, color: '#fde68a' }}>
              Waiting for Admin Approval — Requested Domain: {requestedDomain}
            </strong>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 3 }}>
              Admin will review your request in <strong>Manage Students / Admin Monitor</strong>. Once accepted, your 100 {requestedDomain} Escape Room levels unlock here immediately.
            </div>
          </div>
        </div>
      )}

      {message && (
        <div
          className="card"
          style={{
            borderColor: 'rgba(16, 185, 129, 0.5)',
            background: 'rgba(16, 185, 129, 0.12)',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            color: '#34d399',
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={17} /> {message}
        </div>
      )}
      {errorMsg && <div className="badge badge-rose">{errorMsg}</div>}

      {/* 2-Day Domain Change Rule Banner */}
      <div
        className="card"
        style={{
          padding: '12px 16px',
          borderColor: isChangeLocked
            ? 'rgba(244, 63, 94, 0.55)'
            : hasFirstChoice
            ? 'rgba(34, 211, 238, 0.45)'
            : 'rgba(139, 92, 246, 0.38)',
          background: isChangeLocked
            ? 'rgba(244, 63, 94, 0.11)'
            : hasFirstChoice
            ? 'rgba(34, 211, 238, 0.08)'
            : 'rgba(139, 92, 246, 0.09)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {isChangeLocked ? (
            <Lock size={18} color="#fb7185" />
          ) : (
            <Clock size={18} color="#22d3ee" />
          )}
          <div>
            <strong style={{ fontSize: 13.5, color: isChangeLocked ? '#fda4af' : '#f8fafc' }}>
              {isChangeLocked
                ? 'Domain Change Locked — 2-Day (48-Hour) Limit Expired'
                : hasFirstChoice
                ? '2-Day Domain Change Window Active'
                : 'Domain Policy: 2-Day Change Window After First Selection'}
            </strong>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              {isChangeLocked
                ? `You first chose your domain more than 2 days ago (${activeIntern.first_domain_chosen_at}). Your locked domain is ${requestedDomain || activeIntern.track}.`
                : hasFirstChoice
                ? `First chosen: ${activeIntern.first_domain_chosen_at}. You can switch domains only within 2 days (48 hours) from your first choice.`
                : 'Once you choose your first domain, you can still change it within 2 days (48 hours). After 2 days, changing domain is permanently disabled.'}
            </div>
          </div>
        </div>

        {hasFirstChoice && (
          <span
            className={`badge font-mono ${isChangeLocked ? 'badge-rose' : 'badge-cyan'}`}
            style={{ fontSize: 11.5, padding: '6px 12px' }}
          >
            {isChangeLocked ? (
              <>
                <Lock size={12} /> Locked After 2 Days
              </>
            ) : (
              <>
                <Clock size={12} /> {formatChangeCountdown(secondsLeft)} left
              </>
            )}
          </span>
        )}
      </div>

      {/* Domain Dropdown Selection Form */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Select Domain Course</h3>
            <p className="card-subtitle">
              Click the dropdown to choose Java, MERN Stack, Data Science, AI, React.js, Python, Machine Learning, DevOps, or Web Development
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmitDomain} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-grid-2" style={{ alignItems: 'end' }}>
            <div>
              <label className="field-label" htmlFor="student-domain-select">
                Choose Your Domain / Course
              </label>
              <select
                id="student-domain-select"
                className="select"
                disabled={isChangeLocked}
                value={selectedDomain}
                onChange={(e) => setSelectedDomain(e.target.value)}
                style={{
                  fontSize: 14,
                  padding: '11px 14px',
                  fontWeight: 600,
                  opacity: isChangeLocked ? 0.65 : 1,
                }}
              >
                {DOMAIN_COURSES.map((course) => (
                  <option key={course.name} value={course.name}>
                    {course.name}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="submit"
                className={`btn ${isChangeLocked ? 'btn-danger' : 'btn-primary'}`}
                disabled={submitting || isChangeLocked}
                style={{ padding: '11px 20px' }}
              >
                {isChangeLocked ? <Lock size={15} /> : <Send size={15} />}
                {isChangeLocked
                  ? 'Domain Locked (2 Days Passed)'
                  : submitting
                  ? 'Sending Request...'
                  : hasFirstChoice
                  ? `Change Domain to "${selectedDomain}"`
                  : `Submit "${selectedDomain}" for Admin Approval`}
              </button>
            </div>
          </div>

          {/* Preview of Chosen Domain Curriculum */}
          <div
            style={{
              padding: 16,
              borderRadius: 14,
              background: 'rgba(13, 16, 34, 0.85)',
              border: `1px solid ${selectedMeta.accent}55`,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontWeight: 700, fontSize: 15, color: selectedMeta.accent, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Code2 size={17} /> {selectedMeta.name} — 100-Level Escape Curriculum
              </span>
              <span className="badge badge-violet font-mono">100 Levels · 4 Tiers</span>
            </div>
            <div style={{ fontSize: 13, color: '#e2e8f0' }}>{selectedMeta.tagline}</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              <strong>Progression Roadmap:</strong> {selectedMeta.tiers}
            </div>
          </div>
        </form>
      </div>

      {/* Visual Course Selector Cards Grid */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">All Available Engineering Domains ({DOMAIN_COURSES.length})</h3>
            <p className="card-subtitle">Click any card to select it in the dropdown above</p>
          </div>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
            gap: 12,
          }}
        >
          {DOMAIN_COURSES.map((course) => {
            const isChosen = selectedDomain === course.name;
            const isApprovedHere =
              domainStatus === 'approved' &&
              requestedDomain.toLowerCase() === course.name.toLowerCase();
            return (
              <button
                key={course.name}
                type="button"
                disabled={isChangeLocked}
                onClick={() => !isChangeLocked && setSelectedDomain(course.name)}
                style={{
                  textAlign: 'left',
                  padding: 14,
                  borderRadius: 13,
                  border: isChosen
                    ? `1.5px solid ${course.accent}`
                    : '1px solid rgba(139, 92, 246, 0.2)',
                  background: isChosen
                    ? 'rgba(139, 92, 246, 0.16)'
                    : 'rgba(14, 17, 34, 0.72)',
                  color: '#f8fafc',
                  cursor: isChangeLocked ? 'not-allowed' : 'pointer',
                  opacity: isChangeLocked && !isChosen ? 0.55 : 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                  <strong style={{ fontSize: 14, color: course.accent }}>{course.name}</strong>
                  {isApprovedHere ? (
                    <span className="badge badge-emerald" style={{ fontSize: 9.5 }}>Approved</span>
                  ) : isChosen ? (
                    <span className="badge badge-cyan" style={{ fontSize: 9.5 }}>Selected</span>
                  ) : null}
                </div>
                <span style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  {course.tagline}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
