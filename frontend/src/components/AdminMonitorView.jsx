import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  UserCheck,
  GraduationCap,
  CheckCircle2,
  Clock,
  BarChart3,
  TrendingUp,
  Eye,
  Search,
  Download,
  RotateCcw,
  ClipboardCheck,
  Gift,
  Mail,
  Building2,
  Zap,
  Award,
  AlertTriangle,
  Layers,
  X,
} from 'lucide-react';
import { crmApi } from '../api/client';
import { getInitials, statusBadgeClass } from '../utils/format';
import { toStudentCode } from './PortalAuthView';

export default function AdminMonitorView({
  dashboard,
  interns = [],
  classes = [],
  enrollments = [],
  rewardsData,
  onInspectStudentTrack,
  onNavigate,
  onRefreshAll,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [classFilter, setClassFilter] = useState('ALL');
  const [selectedInternId, setSelectedInternId] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [assignModal, setAssignModal] = useState(null);
  const [savingAction, setSavingAction] = useState(false);
  const [approvingDomainId, setApprovingDomainId] = useState(null);
  const [crmBanner, setCrmBanner] = useState('');

  const pendingDomainStudents = interns.filter((i) => i.domain_status === 'pending');

  const handleDomainApproval = async (student, action) => {
    setApprovingDomainId(student.id);
    try {
      const res = await crmApi.approveInternDomain(student.id, {
        action,
        domain: student.requested_domain || student.track,
      });
      setCrmBanner(
        res?.message ||
          (action === 'approve'
            ? `Approved "${student.requested_domain}" for ${student.full_name}!`
            : `Rejected domain request for ${student.full_name}.`)
      );
      if (onRefreshAll) await onRefreshAll();
    } catch (err) {
      alert(err.message);
    } finally {
      setApprovingDomainId(null);
    }
  };

  const summary = rewardsData?.summary || {
    total_rewards: 0,
    pending_count: 0,
    approved_count: 0,
    dispatched_count: 0,
  };
  const recentCompleted = dashboard?.recent_level_activity || [];

  // Core CRM KPI Calculations
  const totalStudents = interns.length;
  const activeStudents = interns.filter((i) => i.status === 'Active').length;
  const underReviewStudents = interns.filter((i) => i.status === 'Under Review').length;
  const clearedStudents = interns.filter((i) => i.status === 'Cleared').length;

  const totalCompletedLevels = enrollments.reduce(
    (acc, e) => acc + (Number(e.completed_levels) || 0),
    0
  );
  const totalPendingLevels = enrollments.reduce(
    (acc, e) => acc + Math.max(0, (Number(e.total_levels) || 100) - (Number(e.completed_levels) || 0)),
    0
  );
  const totalTargetLevels = totalCompletedLevels + totalPendingLevels;
  const cohortCompletionPct =
    totalTargetLevels > 0 ? Math.round((totalCompletedLevels / totalTargetLevels) * 100) : 0;
  const completed100Count = enrollments.filter((e) => e.status === 'Completed').length;
  const totalCohortXp = enrollments.reduce((acc, e) => acc + (Number(e.total_score) || 0), 0);

  // Merge interns + primary enrollment for unified CRM table & analytics
  const crmStudents = useMemo(() => {
    return interns.map((intern, idx) => {
      const studentEnrollments = enrollments.filter(
        (e) => Number(e.intern_id) === Number(intern.id)
      );
      const primary =
        [...studentEnrollments].sort(
          (a, b) => (Number(b.completed_levels) || 0) - (Number(a.completed_levels) || 0)
        )[0] || null;
      const done = Number(primary?.completed_levels) || 0;
      const total = Number(primary?.total_levels) || 100;
      const pending = primary ? Math.max(0, total - done) : total;
      const pct = primary ? Math.round((done / Math.max(1, total)) * 100) : 0;
      const xp = studentEnrollments.reduce((acc, e) => acc + (Number(e.total_score) || 0), 0);

      return {
        ...intern,
        simple_id: toStudentCode(intern.intern_code, idx),
        enrollments: studentEnrollments,
        primary_enrollment: primary,
        completed_levels: done,
        pending_levels: pending,
        total_levels: total,
        pct,
        total_xp: xp,
        current_level: Number(primary?.current_level) || 1,
        reward_status: primary?.reward_status || null,
      };
    });
  }, [interns, enrollments]);

  // Select default student for Individual Tracking Panel
  useEffect(() => {
    if (!selectedInternId && crmStudents.length > 0) {
      const preferred =
        crmStudents.find((s) => s.primary_enrollment) || crmStudents[0];
      setSelectedInternId(preferred.id);
    }
  }, [crmStudents, selectedInternId]);

  const trackedStudent =
    crmStudents.find((s) => Number(s.id) === Number(selectedInternId)) || crmStudents[0] || null;

  useEffect(() => {
    const eid = trackedStudent?.primary_enrollment?.id;
    if (!eid) {
      setSelectedDetail(null);
      return;
    }
    setLoadingDetail(true);
    crmApi
      .getEnrollmentDetail(eid)
      .then((res) => setSelectedDetail(res))
      .catch(() => setSelectedDetail(null))
      .finally(() => setLoadingDetail(false));
  }, [trackedStudent?.primary_enrollment?.id, trackedStudent?.completed_levels]);

  // Performance Analytics by Track
  const trackAnalytics = useMemo(() => {
    const coreTracks = [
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
    const studentTracks = crmStudents.map((s) => s.track).filter(Boolean);
    const ordered = Array.from(new Set([...coreTracks.filter((t) => studentTracks.includes(t)), ...studentTracks]));
    const tracks = ordered.length > 0 ? ordered : ['Java', 'Python', 'React.js', 'DevOps'];
    return tracks.map((tr) => {
      const group = crmStudents.filter((s) => s.track === tr);
      const count = group.length;
      const avgDone =
        count > 0
          ? Math.round(group.reduce((a, s) => a + s.completed_levels, 0) / count)
          : 0;
      const avgXp =
        count > 0 ? Math.round(group.reduce((a, s) => a + s.total_xp, 0) / count) : 0;
      return { track: tr, count, avgDone, avgXp };
    });
  }, [crmStudents]);

  // Performance Funnel Tiers
  const tierDistribution = useMemo(() => {
    const tiers = [
      { label: 'Tier 1 · Levels 0–25', min: 0, max: 25, color: '#22d3ee' },
      { label: 'Tier 2 · Levels 26–50', min: 26, max: 50, color: '#8b5cf6' },
      { label: 'Tier 3 · Levels 51–75', min: 51, max: 75, color: '#d946ef' },
      { label: 'Tier 4 · Levels 76–99', min: 76, max: 99, color: '#fbbf24' },
      { label: 'Completed · 100/100', min: 100, max: 100, color: '#34d399' },
    ];
    return tiers.map((t) => {
      const count = crmStudents.filter(
        (s) => s.completed_levels >= t.min && s.completed_levels <= t.max
      ).length;
      const pct = totalStudents > 0 ? Math.round((count / totalStudents) * 100) : 0;
      return { ...t, count, pct };
    });
  }, [crmStudents, totalStudents]);

  const filteredStudents = crmStudents.filter((s) => {
    if (statusFilter !== 'All' && s.status !== statusFilter) return false;
    if (
      classFilter !== 'ALL' &&
      !s.enrollments.some((e) => String(e.class_id) === String(classFilter))
    ) {
      return false;
    }
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${s.full_name} ${s.intern_code} ${s.simple_id} ${s.track} ${s.college} ${s.mentor_name}`
      .toLowerCase()
      .includes(q);
  });

  const handleStatusChange = async (internId, newStatus) => {
    try {
      await crmApi.updateIntern(internId, { status: newStatus });
      setCrmBanner(`Updated CRM status to "${newStatus}".`);
      if (onRefreshAll) await onRefreshAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleResetStudentTrack = async (student) => {
    const eid = student?.primary_enrollment?.id;
    if (!eid) return;
    if (!window.confirm(`Reset ${student.full_name}'s 100-level track back to Level 1?`)) {
      return;
    }
    setSavingAction(true);
    try {
      await crmApi.resetEnrollment(eid);
      setCrmBanner(`Reset ${student.full_name} back to Level 1.`);
      if (onRefreshAll) await onRefreshAll();
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingAction(false);
    }
  };

  const openAssignQuestionModal = (student) => {
    const eid = student?.primary_enrollment?.id;
    if (!eid) return;
    const lvlNum = Number(student.current_level) || 1;
    const lvlDef = (selectedDetail?.levels || []).find(
      (l) => Number(l.level_number) === lvlNum
    ) || {};
    setAssignModal({
      enrollment_id: eid,
      student_name: student.full_name,
      level_number: lvlNum,
      task_title: lvlDef.title || `Level ${lvlNum} Challenge`,
      task_type: lvlDef.challenge_type || 'Bug Fix',
      task_prompt: lvlDef.prompt || '',
      code_snippet: lvlDef.code_snippet || '',
      hint_text: lvlDef.hint_text || '',
      expected_answer: lvlDef.expected_answer || '',
      points: Number(lvlDef.points) || 50,
    });
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignModal) return;
    setSavingAction(true);
    try {
      await crmApi.assignStudentLevel(assignModal.enrollment_id, {
        level_number: Number(assignModal.level_number),
        task_title: assignModal.task_title,
        task_type: assignModal.task_type,
        task_prompt: assignModal.task_prompt,
        code_snippet: assignModal.code_snippet,
        hint_text: assignModal.hint_text,
        expected_answer: assignModal.expected_answer,
        points: Number(assignModal.points) || 50,
        assigned_by: 'Admin',
      });
      setCrmBanner(
        `Assigned Level ${assignModal.level_number} question to ${assignModal.student_name}.`
      );
      setAssignModal(null);
      if (onRefreshAll) await onRefreshAll();
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingAction(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Login ID',
      'Intern Code',
      'Full Name',
      'Email',
      'Track',
      'Mentor',
      'CRM Status',
      'Completed Levels',
      'Pending Levels',
      'Current Level',
      'Total XP',
      'Company Reward',
    ];
    const rows = filteredStudents.map((s) => [
      s.simple_id,
      s.intern_code,
      s.full_name,
      s.email,
      s.track,
      s.mentor_name,
      s.status,
      s.completed_levels,
      s.pending_levels,
      s.current_level,
      s.total_xp,
      s.reward_status || 'Pending Level 100',
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Internship-CRM-Student-Progress.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Compute Zone 1..4 summary for tracked individual student
  const zoneStats = useMemo(() => {
    const lvls = selectedDetail?.levels || [];
    const zones = [
      { id: 'Z1', label: 'Zone 1 (1–25)', min: 1, max: 25 },
      { id: 'Z2', label: 'Zone 2 (26–50)', min: 26, max: 50 },
      { id: 'Z3', label: 'Zone 3 (51–75)', min: 51, max: 75 },
      { id: 'Z4', label: 'Zone 4 (76–100)', min: 76, max: 100 },
    ];
    return zones.map((z) => {
      const subset = lvls.filter((l) => l.level_number >= z.min && l.level_number <= z.max);
      const done = subset.filter((l) => l.is_completed).length;
      const total = subset.length || 25;
      return { ...z, done, total };
    });
  }, [selectedDetail]);

  const recentSolvedByTracked = useMemo(() => {
    const lvls = selectedDetail?.levels || [];
    return lvls.filter((l) => l.is_completed).slice(-5).reverse();
  }, [selectedDetail]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* CRM Command Header */}
      <div
        className="card"
        style={{
          borderColor: 'rgba(139, 92, 246, 0.35)',
          background:
            'linear-gradient(135deg, rgba(124, 58, 237, 0.16), rgba(34, 211, 238, 0.08), var(--bg-surface))',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
            <span className="badge badge-amber font-mono">ADMIN CRM COMMAND CENTER</span>
            <span className="badge badge-cyan font-mono">
              Internship Progress &amp; Analytics
            </span>
          </div>
          <h2 className="font-gaming" style={{ fontSize: 21 }}>
            INTERNSHIP CRM · STUDENT ANALYTICS &amp; TRACKING
          </h2>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>
            Monitor student counts, completed vs pending levels, performance analytics, individual student lifecycles, and Company Rewards
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm btn-primary" onClick={() => onNavigate('interns')}>
            <Users size={14} /> Add / Enroll Students
          </button>
          <button type="button" className="btn btn-sm btn-cyan" onClick={() => onNavigate('classes')}>
            <GraduationCap size={14} /> Levels &amp; Classes
          </button>
          <button type="button" className="btn btn-sm" onClick={() => onNavigate('rewards')}>
            <Gift size={14} color="#fbbf24" /> Approve Rewards ({summary.pending_count || 0})
          </button>
          <button type="button" className="btn btn-sm" onClick={handleExportCsv}>
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {pendingDomainStudents.length > 0 && (
        <div
          className="card"
          style={{
            borderColor: 'rgba(245, 158, 11, 0.55)',
            background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.12), rgba(17, 20, 38, 0.96))',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 14.5, color: '#fde68a', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Clock size={16} color="#fbbf24" /> Student Domain Requests Pending Approval ({pendingDomainStudents.length})
            </strong>
          </div>
          {pendingDomainStudents.map((stu) => (
            <div
              key={stu.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                flexWrap: 'wrap',
                padding: '9px 12px',
                borderRadius: 10,
                background: 'rgba(13, 16, 34, 0.85)',
                border: '1px solid rgba(245, 158, 11, 0.35)',
              }}
            >
              <div style={{ fontSize: 13 }}>
                <strong>{stu.full_name}</strong> ({toStudentCode(stu.intern_code)}) requested{' '}
                <span className="badge badge-cyan">{stu.requested_domain}</span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  disabled={approvingDomainId === stu.id}
                  onClick={() => handleDomainApproval(stu, 'approve')}
                >
                  <CheckCircle2 size={13} />{' '}
                  {approvingDomainId === stu.id
                    ? 'Approving...'
                    : `Approve "${stu.requested_domain}" & Unlock 100 Levels`}
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  disabled={approvingDomainId === stu.id}
                  onClick={() => handleDomainApproval(stu, 'reject')}
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {crmBanner && (
        <div
          className="card"
          style={{
            padding: '10px 14px',
            borderColor: 'rgba(16, 185, 129, 0.45)',
            background: 'rgba(16, 185, 129, 0.12)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#6ee7b7' }}>
            <CheckCircle2 size={15} /> {crmBanner}
          </span>
          <button type="button" className="btn btn-sm" onClick={() => setCrmBanner('')}>
            <X size={12} />
          </button>
        </div>
      )}

      {/* 6 CRM Core Metric KPIs: Total Students, Active Students, Completed Levels, Pending Levels, Avg Score, Rewards */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))' }}>
        <div className="kpi-card">
          <div className="kpi-top">
            <span>Total Students</span>
            <span className="kpi-icon" style={{ background: 'var(--accent-cyan-soft)', color: '#22d3ee' }}>
              <Users size={18} />
            </span>
          </div>
          <div className="kpi-value">{totalStudents}</div>
          <div className="kpi-foot">{clearedStudents} Cleared · {underReviewStudents} Review</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Active Students</span>
            <span className="kpi-icon" style={{ background: 'var(--accent-emerald-soft)', color: '#34d399' }}>
              <UserCheck size={18} />
            </span>
          </div>
          <div className="kpi-value">{activeStudents}</div>
          <div className="kpi-foot">{enrollments.length} enrolled class tracks</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Completed Levels</span>
            <span className="kpi-icon" style={{ background: 'var(--accent-violet-soft)', color: '#c084fc' }}>
              <CheckCircle2 size={18} />
            </span>
          </div>
          <div className="kpi-value">{totalCompletedLevels}</div>
          <div className="kpi-foot">{completed100Count} students cleared all 100/100</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Pending Levels</span>
            <span className="kpi-icon" style={{ background: 'var(--accent-amber-soft)', color: '#fbbf24' }}>
              <Clock size={18} />
            </span>
          </div>
          <div className="kpi-value">{totalPendingLevels}</div>
          <div className="kpi-foot">{cohortCompletionPct}% cohort completion rate</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Cohort Total XP</span>
            <span className="kpi-icon" style={{ background: 'var(--accent-magenta-soft)', color: '#e879f9' }}>
              <Zap size={18} />
            </span>
          </div>
          <div className="kpi-value">{totalCohortXp.toLocaleString()}</div>
          <div className="kpi-foot">Pending HR Rewards: {summary.pending_count || 0}</div>
        </div>
      </div>

      {/* Student Performance Analytics Row */}
      <div className="grid-2">
        {/* Track-wise Performance Analytics */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <BarChart3 size={16} color="#22d3ee" /> Student Performance Analytics (By Track)
              </h3>
              <p className="card-subtitle">Average levels completed and technical XP per skill track</p>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {trackAnalytics.map((item) => (
              <div
                key={item.track}
                style={{
                  padding: '10px 12px',
                  borderRadius: 11,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <strong style={{ fontSize: 13 }}>{item.track}</strong>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span className="badge badge-slate font-mono" style={{ fontSize: 10.5 }}>
                      {item.count} Students
                    </span>
                    <span className="font-mono" style={{ fontSize: 12, color: '#34d399', fontWeight: 700 }}>
                      Avg {item.avgDone}/100 ({item.avgXp.toLocaleString()} XP)
                    </span>
                  </div>
                </div>
                <div className="xp-progress-track" style={{ height: 7 }}>
                  <div className="xp-progress-fill" style={{ width: `${Math.max(3, item.avgDone)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cohort Level Tier Funnel & Needs Attention */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <TrendingUp size={16} color="#d946ef" /> Cohort Progression Funnel (Levels 1–100)
              </h3>
              <p className="card-subtitle">Student distribution across the 100-level roadmap</p>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {tierDistribution.map((tier) => (
              <div key={tier.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600 }}>{tier.label}</span>
                  <span className="font-mono" style={{ color: tier.color }}>
                    {tier.count} students ({tier.pct}%)
                  </span>
                </div>
                <div className="xp-progress-track" style={{ height: 7 }}>
                  <div
                    style={{
                      height: '100%',
                      borderRadius: 999,
                      width: `${Math.max(4, tier.pct)}%`,
                      background: tier.color,
                      transition: 'width 0.5s ease',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main CRM Split: Student Directory & Progress Table + Individual Student Tracking Process */}
      <div className="crm-split-grid">
        {/* Left: Student CRM Progress Table */}
        <div className="card">
          <div className="card-header" style={{ flexWrap: 'wrap' }}>
            <div>
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Layers size={16} color="#22d3ee" /> Student CRM Pipeline ({filteredStudents.length})
              </h3>
              <p className="card-subtitle">Click any student row to inspect their individual tracking workflow</p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 175 }}>
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  left: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                className="input"
                style={{ paddingLeft: 32, paddingTop: 7, paddingBottom: 7, fontSize: 12.5 }}
                placeholder="Search name, stu1, track..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="select"
              style={{ width: 'auto', padding: '7px 10px', fontSize: 12 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Under Review">Under Review</option>
              <option value="Cleared">Cleared</option>
            </select>

            <select
              className="select"
              style={{ width: 'auto', padding: '7px 10px', fontSize: 12 }}
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
            >
              <option value="ALL">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.class_code}
                </option>
              ))}
            </select>
          </div>

          <div className="table-wrap">
            <table className="crm-table table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Completed / Pending</th>
                  <th>XP</th>
                  <th>CRM Status</th>
                  <th style={{ textAlign: 'right' }}>Track</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((s) => {
                  const isSelected = Number(trackedStudent?.id) === Number(s.id);
                  return (
                    <tr
                      key={s.id}
                      onClick={() => setSelectedInternId(s.id)}
                      style={{
                        cursor: 'pointer',
                        background: isSelected ? 'rgba(34, 211, 238, 0.09)' : undefined,
                      }}
                    >
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <div
                            className="avatar-circle"
                            style={{ background: s.avatar_color || '#8b5cf6', width: 32, height: 32, fontSize: 11 }}
                          >
                            {getInitials(s.full_name)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 13 }}>
                              {s.full_name}{' '}
                              <span className="font-mono" style={{ fontSize: 10.5, color: '#22d3ee' }}>
                                ({s.simple_id})
                              </span>
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                              {s.track} · Lv.{s.current_level}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ minWidth: 135 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                          <span style={{ color: '#34d399', fontWeight: 600 }}>{s.completed_levels} done</span>
                          <span style={{ color: '#fbbf24' }}>{s.pending_levels} left</span>
                        </div>
                        <div className="xp-progress-track" style={{ height: 6 }}>
                          <div className="xp-progress-fill" style={{ width: `${s.pct}%` }} />
                        </div>
                      </td>
                      <td className="font-mono" style={{ fontWeight: 700, color: '#f0abfc', fontSize: 12 }}>
                        {s.total_xp.toLocaleString()}
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <select
                          className="select"
                          style={{ width: 116, padding: '4px 7px', fontSize: 11.5 }}
                          value={s.status}
                          onChange={(e) => handleStatusChange(s.id, e.target.value)}
                        >
                          <option value="Active">Active</option>
                          <option value="Under Review">Under Review</option>
                          <option value="Cleared">Cleared</option>
                        </select>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className={`btn btn-sm ${isSelected ? 'btn-primary' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedInternId(s.id);
                          }}
                        >
                          <Eye size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredStudents.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: 20 }}>
                      No students match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Individual Student Tracking Process Inspector */}
        <div className="card" style={{ borderColor: 'rgba(34, 211, 238, 0.35)', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {trackedStudent ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    className="player-avatar-frame"
                    style={{
                      width: 48,
                      height: 48,
                      fontSize: 15,
                      borderRadius: 13,
                      background: trackedStudent.avatar_color || '#8b5cf6',
                    }}
                  >
                    {getInitials(trackedStudent.full_name)}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>{trackedStudent.full_name}</div>
                    <div className="font-mono" style={{ fontSize: 11.5, color: '#22d3ee' }}>
                      {trackedStudent.simple_id} · {trackedStudent.intern_code}
                    </div>
                  </div>
                </div>
                <span className={statusBadgeClass(trackedStudent.status)}>
                  {trackedStudent.status}
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 8,
                  padding: 10,
                  borderRadius: 11,
                  background: 'var(--bg-elevated)',
                  fontSize: 11.5,
                  color: 'var(--text-secondary)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflow: 'hidden' }}>
                  <Mail size={13} color="#22d3ee" />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {trackedStudent.email}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Building2 size={13} color="#c084fc" />
                  <span>{trackedStudent.college}</span>
                </div>
                <div>Track: <strong style={{ color: '#f8fafc' }}>{trackedStudent.track}</strong></div>
                <div>Mentor: <strong style={{ color: '#f8fafc' }}>{trackedStudent.mentor_name}</strong></div>
              </div>

              {/* 4-Step Individual Student Lifecycle Stepper */}
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#c4b5fd', marginBottom: 8 }}>
                  Individual Tracking Lifecycle
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {[
                    {
                      step: '1. Class Enrollment',
                      done: Boolean(trackedStudent.primary_enrollment),
                      detail: trackedStudent.primary_enrollment
                        ? trackedStudent.primary_enrollment.class_title
                        : 'Not enrolled in a class yet',
                    },
                    {
                      step: '2. 100-Level Progression',
                      done: trackedStudent.completed_levels > 0,
                      detail: `${trackedStudent.completed_levels} completed · ${trackedStudent.pending_levels} pending (Open: L${trackedStudent.current_level})`,
                    },
                    {
                      step: '3. 100/100 Final Completion',
                      done: trackedStudent.completed_levels >= trackedStudent.total_levels,
                      detail:
                        trackedStudent.completed_levels >= trackedStudent.total_levels
                          ? 'All 100 technical & coding levels cleared'
                          : `${trackedStudent.pct}% complete`,
                    },
                    {
                      step: '4. Company Reward & Certificate',
                      done: Boolean(trackedStudent.reward_status),
                      detail: trackedStudent.reward_status || 'Unlocks at Level 100',
                    },
                  ].map((st) => (
                    <div
                      key={st.step}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 9,
                        background: st.done ? 'rgba(16, 185, 129, 0.1)' : 'rgba(24, 28, 53, 0.7)',
                        border: st.done
                          ? '1px solid rgba(16, 185, 129, 0.35)'
                          : '1px solid var(--border-subtle)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 700 }}>{st.step}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{st.detail}</div>
                      </div>
                      {st.done ? (
                        <CheckCircle2 size={15} color="#34d399" />
                      ) : (
                        <Clock size={14} color="#fbbf24" />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Zone Breakdown */}
              {trackedStudent.primary_enrollment && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    <span>Zone Breakdown</span>
                    {loadingDetail && <span className="font-mono" style={{ color: '#22d3ee' }}>Syncing...</span>}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    {zoneStats.map((z) => (
                      <div
                        key={z.id}
                        style={{
                          padding: '7px 9px',
                          borderRadius: 8,
                          background: 'var(--bg-elevated)',
                          fontSize: 11.5,
                          display: 'flex',
                          justifyContent: 'space-between',
                        }}
                      >
                        <span style={{ color: 'var(--text-secondary)' }}>{z.label}</span>
                        <strong className="font-mono" style={{ color: z.done === z.total ? '#34d399' : '#22d3ee' }}>
                          {z.done}/{z.total}
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Cleared Levels by this Individual Student */}
              {recentSolvedByTracked.length > 0 && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    Recent Cleared Levels (Answers Audit)
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {recentSolvedByTracked.map((lvl) => (
                      <div
                        key={lvl.level_number}
                        style={{
                          padding: '6px 9px',
                          borderRadius: 8,
                          background: 'rgba(255,255,255,0.03)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontSize: 11.5,
                        }}
                      >
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200 }}>
                          <strong className="font-mono" style={{ color: '#22d3ee' }}>L{lvl.level_number}</strong> {lvl.title.replace(/^Level \d+:\s*/i, '')}
                        </span>
                        <span className="font-mono" style={{ color: '#34d399' }}>
                          {lvl.submitted_answer} (+{lvl.points_earned})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Admin Role Actions on Individual Student */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 6, borderTop: '1px solid var(--border-subtle)' }}>
                {trackedStudent.primary_enrollment ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-sm btn-cyan"
                      onClick={() => onInspectStudentTrack(trackedStudent.primary_enrollment.id)}
                    >
                      <Eye size={13} /> Inspect 100 Levels
                    </button>
                    {trackedStudent.completed_levels < trackedStudent.total_levels && (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => openAssignQuestionModal(trackedStudent)}
                      >
                        <ClipboardCheck size={13} /> Assign L{trackedStudent.current_level} Question
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      disabled={savingAction}
                      onClick={() => handleResetStudentTrack(trackedStudent)}
                    >
                      <RotateCcw size={13} /> Reset L1
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => onNavigate('interns')}
                  >
                    <GraduationCap size={13} /> Enroll Student into Class
                  </button>
                )}
                {trackedStudent.reward_status && (
                  <button
                    type="button"
                    className="btn btn-sm btn-amber"
                    onClick={() => onNavigate('rewards')}
                  >
                    <Award size={13} /> Manage Reward
                  </button>
                )}
              </div>
            </>
          ) : (
            <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: 24 }}>
              No students found yet.
            </div>
          )}
        </div>
      </div>

      {/* Bottom: Live Cohort Activity Feed */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={15} color="#fbbf24" /> Recent Activity &amp; Progress Feed
            </h3>
            <p className="card-subtitle">Latest coding levels cleared across all enrolled interns</p>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
          {recentCompleted.slice(0, 6).map((act) => (
            <div
              key={act.id}
              style={{
                padding: '10px 12px',
                borderRadius: 11,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 12.5 }}>
                  {act.intern_name}{' '}
                  <span className="badge badge-cyan font-mono" style={{ fontSize: 10 }}>
                    L{act.level_number}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {act.title}
                </div>
              </div>
              <span className="badge badge-emerald font-mono" style={{ flexShrink: 0 }}>
                +{act.points_earned} XP
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Admin Inline Assign Level Question Modal */}
      {assignModal && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: 600 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: 17 }}>
                  Assign Level {assignModal.level_number} Question to {assignModal.student_name}
                </h3>
              </div>
              <button className="btn btn-sm" onClick={() => setAssignModal(null)}>
                <X size={14} />
              </button>
            </div>
            <form onSubmit={handleAssignSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-grid-2">
                <div>
                  <label className="field-label">Level #</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    className="input font-mono"
                    required
                    value={assignModal.level_number}
                    onChange={(e) => setAssignModal({ ...assignModal, level_number: e.target.value })}
                  />
                </div>
                <div>
                  <label className="field-label">Challenge Title</label>
                  <input
                    className="input"
                    required
                    value={assignModal.task_title}
                    onChange={(e) => setAssignModal({ ...assignModal, task_title: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="field-label">Technical / Coding Question Prompt</label>
                <textarea
                  className="textarea"
                  rows={2}
                  required
                  value={assignModal.task_prompt}
                  onChange={(e) => setAssignModal({ ...assignModal, task_prompt: e.target.value })}
                />
              </div>
              <div>
                <label className="field-label">Code Snippet</label>
                <textarea
                  className="textarea font-mono"
                  rows={3}
                  value={assignModal.code_snippet}
                  onChange={(e) => setAssignModal({ ...assignModal, code_snippet: e.target.value })}
                />
              </div>
              <div className="form-grid-2">
                <div>
                  <label className="field-label">Expected Answer</label>
                  <input
                    className="input font-mono"
                    required
                    value={assignModal.expected_answer}
                    onChange={(e) => setAssignModal({ ...assignModal, expected_answer: e.target.value })}
                  />
                </div>
                <div>
                  <label className="field-label">Hint</label>
                  <input
                    className="input"
                    required
                    value={assignModal.hint_text}
                    onChange={(e) => setAssignModal({ ...assignModal, hint_text: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn" onClick={() => setAssignModal(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingAction}>
                  <ClipboardCheck size={14} /> {savingAction ? 'Assigning...' : 'Assign Question'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
