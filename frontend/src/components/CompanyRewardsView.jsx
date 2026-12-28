import React, { useState } from 'react';
import {
  Gift,
  Trophy,
  CheckCircle2,
  Send,
  Clock,
  Building2,
  Edit3,
  X,
  ArrowRight,
  Zap,
  Medal,
  Award,
  FileBadge2,
  Printer,
  Download,
  Crown,
  Plus,
  Trash2,
} from 'lucide-react';
import { crmApi } from '../api/client';
import { getInitials } from '../utils/format';

const XP_MILESTONES = [
  { id: 'xp1', title: 'Foundations Clear (L25)', xp: '+500 Bonus XP', req: 25, color: '#22d3ee' },
  { id: 'xp2', title: 'Frontend Mastery (L50)', xp: '+1,000 Bonus XP', req: 50, color: '#8b5cf6' },
  { id: 'xp3', title: 'Backend & SQL Vault (L75)', xp: '+1,500 Bonus XP', req: 75, color: '#d946ef' },
  { id: 'xp4', title: 'Final Boss 100/100', xp: '+3,000 Bonus XP', req: 100, color: '#fbbf24' },
];

const BADGES_CATALOG = [
  { id: 'bd1', title: 'Arena Initiate', desc: 'Joined 100-Level Arena', req: 0, color: '#22d3ee' },
  { id: 'bd2', title: 'First Lock Cracked', desc: 'Cleared Level 1', req: 1, color: '#34d399' },
  { id: 'bd3', title: 'Citadel Striker', desc: 'Cleared 25+ Levels', req: 25, color: '#8b5cf6' },
  { id: 'bd4', title: 'Neon Grid Pro', desc: 'Cleared 50+ Levels', req: 50, color: '#06b6d4' },
  { id: 'bd5', title: 'Vault Architect', desc: 'Cleared 75+ Levels', req: 75, color: '#d946ef' },
  { id: 'bd6', title: '100-Level Legend', desc: 'Cleared All 100 Levels', req: 100, color: '#fbbf24' },
];

const TROPHIES_CATALOG = [
  { id: 'tr1', title: 'Zone 1 Citadel Cup', reqLevels: 25, reqBoss: 0, color: '#22d3ee' },
  { id: 'tr2', title: 'Boss Raider Trophy', reqLevels: 0, reqBoss: 1, color: '#d946ef' },
  { id: 'tr3', title: 'Zone 3 SQL Champion', reqLevels: 75, reqBoss: 0, color: '#8b5cf6' },
  { id: 'tr4', title: 'Grandmaster 100 Cup', reqLevels: 100, reqBoss: 0, color: '#fbbf24' },
];

export default function CompanyRewardsView({
  rewardsData,
  enrollments = [],
  attempts = [],
  selectedEnrollmentId,
  onSelectEnrollment,
  onLaunchStudentTrack,
  onRefreshAll,
  isAdminMode = false,
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [editingReward, setEditingReward] = useState(null);
  const [claimingReward, setClaimingReward] = useState(null);
  const [claimNote, setClaimNote] = useState('');
  const [certificatePreview, setCertificatePreview] = useState(null);
  const [catalogFilter, setCatalogFilter] = useState('All');
  const [editingCatalogItem, setEditingCatalogItem] = useState(null);
  const [savingCatalog, setSavingCatalog] = useState(false);
  const [saving, setSaving] = useState(false);
  const [vaultBanner, setVaultBanner] = useState('');
  const [claimedMilestones, setClaimedMilestones] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cv_claimed_milestones') || '{}');
    } catch {
      return {};
    }
  });

  const rewards = rewardsData?.rewards || [];
  const rawCatalog = rewardsData?.catalog || [];
  const xpItems =
    rawCatalog.filter((c) => c.category === 'XP' && (isAdminMode || Number(c.is_active) === 1)).length > 0
      ? rawCatalog
          .filter((c) => c.category === 'XP' && (isAdminMode || Number(c.is_active) === 1))
          .map((c) => ({ ...c, xp: c.reward_value, req: Number(c.required_level) || 0 }))
      : XP_MILESTONES;
  const badgeItems =
    rawCatalog.filter((c) => c.category === 'Badge' && (isAdminMode || Number(c.is_active) === 1)).length > 0
      ? rawCatalog
          .filter((c) => c.category === 'Badge' && (isAdminMode || Number(c.is_active) === 1))
          .map((c) => ({ ...c, desc: c.description, req: Number(c.required_level) || 0 }))
      : BADGES_CATALOG;
  const trophyItems =
    rawCatalog.filter((c) => c.category === 'Trophy' && (isAdminMode || Number(c.is_active) === 1)).length > 0
      ? rawCatalog
          .filter((c) => c.category === 'Trophy' && (isAdminMode || Number(c.is_active) === 1))
          .map((c) => ({ ...c, reqLevels: Number(c.required_level) || 0, reqBoss: 0 }))
      : TROPHIES_CATALOG;
  const certItems = rawCatalog.filter(
    (c) => c.category === 'Certificate' && (isAdminMode || Number(c.is_active) === 1)
  );
  const filteredCatalog = rawCatalog.filter((c) =>
    catalogFilter === 'All' ? true : c.category === catalogFilter
  );

  const openNewCatalogModal = (defaultCategory = 'XP') => {
    setEditingCatalogItem({
      isNew: true,
      category: defaultCategory,
      title: '',
      description: '',
      reward_value: defaultCategory === 'XP' ? '+500 Bonus XP' : '',
      required_level: 25,
      color: '#22d3ee',
      is_active: 1,
    });
  };

  const handleSaveCatalogItem = async (e) => {
    e.preventDefault();
    if (!editingCatalogItem) return;
    setSavingCatalog(true);
    try {
      const payload = {
        category: editingCatalogItem.category,
        title: editingCatalogItem.title,
        description: editingCatalogItem.description || '',
        reward_value: editingCatalogItem.reward_value,
        required_level: Number(editingCatalogItem.required_level) || 0,
        color: editingCatalogItem.color || '#22d3ee',
        is_active: editingCatalogItem.is_active ? 1 : 0,
      };
      if (editingCatalogItem.isNew) {
        await crmApi.createRewardCatalogItem(payload);
        setVaultBanner(`Created ${payload.category}: "${payload.title}"!`);
      } else {
        await crmApi.updateRewardCatalogItem(editingCatalogItem.id, payload);
        setVaultBanner(`Updated ${payload.category}: "${payload.title}"!`);
      }
      setEditingCatalogItem(null);
      await onRefreshAll();
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingCatalog(false);
    }
  };

  const handleDeleteCatalogItem = async (item) => {
    if (!window.confirm(`Delete ${item.category} "${item.title}"?`)) return;
    try {
      await crmApi.deleteRewardCatalogItem(item.id);
      setVaultBanner(`Deleted ${item.category}: "${item.title}".`);
      await onRefreshAll();
    } catch (err) {
      alert(err.message);
    }
  };
  const summary = rewardsData?.summary || {
    total_rewards: 0,
    pending_count: 0,
    approved_count: 0,
    dispatched_count: 0,
  };
  const approaching = rewardsData?.approaching || [];

  const activeEnrollment =
    enrollments.find((e) => Number(e.id) === Number(selectedEnrollmentId)) ||
    enrollments[0] ||
    null;
  const completedLevels = Number(activeEnrollment?.completed_levels) || 0;
  const playerBossWins = activeEnrollment
    ? attempts.filter(
        (a) =>
          Number(a.intern_id) === Number(activeEnrollment.intern_id) && a.status === 'Escaped'
      ).length
    : 0;

  const scopedRewards =
    !isAdminMode && activeEnrollment
      ? rewards.filter((r) => Number(r.intern_id) === Number(activeEnrollment.intern_id))
      : rewards;

  const effectiveSummary = !isAdminMode
    ? {
        total_rewards: scopedRewards.length,
        pending_count: scopedRewards.filter((r) => r.status === 'Unlocked - Pending Approval').length,
        approved_count: scopedRewards.filter((r) => r.status === 'Approved').length,
        dispatched_count: scopedRewards.filter((r) => r.status === 'Dispatched').length,
      }
    : summary;

  const filtered = scopedRewards.filter((r) => {
    if (statusFilter === 'All') return true;
    return r.status === statusFilter;
  });

  const handleDownloadCertificate = (cert) => {
    if (!cert) return;
    const issuedDate = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Certificate - ${cert.name}</title>
<style>
  body { margin: 0; padding: 40px; font-family: 'Segoe UI', Arial, sans-serif; background: #080912; color: #f8fafc; display: grid; place-items: center; min-height: 100vh; }
  .cert { max-width: 780px; width: 100%; padding: 48px; border-radius: 22px; border: 3px solid #d946ef; background: radial-gradient(circle at top right, rgba(217,70,239,0.2), transparent 50%), #111426; text-align: center; box-shadow: 0 24px 60px rgba(0,0,0,0.65); }
  .badge { display: inline-block; padding: 6px 14px; border-radius: 999px; background: rgba(245,158,11,0.16); color: #fbbf24; font-family: monospace; font-weight: 700; font-size: 13px; border: 1px solid rgba(245,158,11,0.45); }
  h1 { font-size: 30px; letter-spacing: 0.06em; margin: 18px 0 8px; color: #ffffff; }
  .name { font-size: 36px; font-weight: 800; color: #f0abfc; margin: 14px 0 6px; }
  .meta { font-family: monospace; color: #22d3ee; font-size: 14px; margin-bottom: 18px; }
  .desc { font-size: 16px; color: #e2e8f0; line-height: 1.6; max-width: 560px; margin: 0 auto 28px; }
  .footer { display: flex; justify-content: space-between; padding-top: 20px; border-top: 1px solid rgba(139,92,246,0.3); font-size: 13px; color: #9ca3af; }
</style>
</head>
<body>
  <div class="cert">
    <span class="badge">${cert.certCode}</span>
    <h1>CERTIFICATE OF TECHNICAL MASTERY</h1>
    <div>Awarded by Coding Escape Room · Internship Arena to</div>
    <div class="name">${cert.name}</div>
    <div class="meta">Intern ID: ${cert.code} · ${cert.track}</div>
    <div class="desc">For successfully clearing <strong>${cert.levels} Coding Escape Levels</strong> and earning <strong>${Number(cert.xp).toLocaleString()} Technical XP</strong>.</div>
    <div class="footer">
      <span>Issued Date: ${issuedDate}</span>
      <span>Verified by Company Engineering Lead</span>
    </div>
  </div>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Certificate-${cert.code || 'Intern'}-${cert.certCode || 'CODEVERSE'}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleQuickStatus = async (reward, nextStatus) => {
    try {
      await crmApi.updateReward(reward.id, {
        status: nextStatus,
        approved_by: reward.approved_by || 'Company HR & Engineering Lead',
      });
      setVaultBanner(`Reward ${reward.reward_code} marked as ${nextStatus}!`);
      await onRefreshAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleClaimMilestone = async (m) => {
    if (!activeEnrollment) return;
    if (typeof m.id === 'number') {
      try {
        const res = await crmApi.claimBonusXp(activeEnrollment.id, m.id);
        setVaultBanner(res.message || `Claimed ${m.xp} for ${m.title}!`);
        await onRefreshAll();
      } catch (err) {
        alert(err.message);
      }
      return;
    }
    const key = `${activeEnrollment.id}:${m.id}`;
    const updated = { ...claimedMilestones, [key]: true };
    setClaimedMilestones(updated);
    try {
      localStorage.setItem('cv_claimed_milestones', JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
    setVaultBanner(`Claimed ${m.xp} for ${m.title}!`);
  };

  const openEditMilestone = (item) => {
    const isDbRow = typeof item.id === 'number';
    setEditingCatalogItem({
      ...item,
      isNew: !isDbRow,
      category: item.category || 'XP',
      reward_value: item.reward_value || item.xp || '+500 Bonus XP',
      required_level: Number(item.required_level ?? item.req ?? item.reqLevels ?? 25),
      description: item.description || item.desc || '',
      is_active: item.is_active ?? 1,
    });
  };

  const handleSubmitClaim = async (e) => {
    e.preventDefault();
    if (!claimingReward || saving) return;
    setSaving(true);
    try {
      const nextStatus =
        claimingReward.status === 'Unlocked - Pending Approval' ? 'Approved' : claimingReward.status;
      await crmApi.updateReward(claimingReward.id, {
        status: nextStatus,
        company_notes: claimNote.trim()
          ? `Player Claimed: ${claimNote.trim()}`
          : claimingReward.company_notes || 'Player claimed reward voucher in Rewards Vault.',
      });
      setVaultBanner(`Successfully claimed ${claimingReward.reward_title} (${claimingReward.reward_code})!`);
      setClaimingReward(null);
      setClaimNote('');
      await onRefreshAll();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveModal = async (e) => {
    e.preventDefault();
    if (!editingReward) return;
    setSaving(true);
    try {
      await crmApi.updateReward(editingReward.id, {
        status: editingReward.status,
        reward_type: editingReward.reward_type,
        reward_title: editingReward.reward_title,
        reward_value: editingReward.reward_value,
        approved_by: editingReward.approved_by || 'Company HR Lead',
        company_notes: editingReward.company_notes || '',
      });
      setEditingReward(null);
      await onRefreshAll();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const rewardStatusBadge = (status) => {
    if (status === 'Dispatched') return 'badge badge-emerald';
    if (status === 'Approved') return 'badge badge-cyan';
    return 'badge badge-amber';
  };

  return (
    <div className="view-transition">
      {/* Player Vault Header */}
      <div
        className="card"
        style={{
          borderColor: 'rgba(217, 70, 239, 0.42)',
          background:
            'linear-gradient(135deg, rgba(124, 58, 237, 0.22), rgba(217, 70, 239, 0.14), var(--bg-surface))',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
            <span className="badge badge-amber">
              <Crown size={12} /> {isAdminMode ? 'MANAGE REWARDS' : 'MY REWARDS VAULT'}
            </span>
            {isAdminMode && enrollments.length > 0 && onSelectEnrollment ? (
              <select
                className="select"
                style={{ width: 'auto', minWidth: 220, padding: '4px 10px', fontSize: 12 }}
                value={activeEnrollment?.id || ''}
                onChange={(e) => onSelectEnrollment(Number(e.target.value))}
              >
                {enrollments.map((enr) => (
                  <option key={enr.id} value={enr.id}>
                    {enr.intern_name} · {enr.completed_levels}/{enr.total_levels} Levels
                  </option>
                ))}
              </select>
            ) : activeEnrollment ? (
              <span className="badge badge-cyan font-mono">
                {activeEnrollment.intern_code} · {activeEnrollment.intern_name} · {completedLevels}/100 Levels
              </span>
            ) : null}
          </div>
          <h2 className="font-gaming" style={{ fontSize: 21 }}>
            XP REWARDS, BADGES, TROPHIES &amp; CERTIFICATES
          </h2>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>
            Unlock XP milestones, skill badges, boss trophies, verified certificates, and Company Rewards at Level 100
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {activeEnrollment && completedLevels >= 1 ? (
            <button
              className="btn btn-primary"
              onClick={() =>
                setCertificatePreview({
                  name: activeEnrollment.intern_name,
                  code: activeEnrollment.intern_code,
                  track: activeEnrollment.class_title,
                  levels: `${completedLevels}/${activeEnrollment.total_levels}`,
                  xp: activeEnrollment.total_score,
                  certCode: `CERT-2026-${String(activeEnrollment.id).padStart(4, '0')}`,
                })
              }
            >
              <FileBadge2 size={15} /> View My Certificate
            </button>
          ) : activeEnrollment ? (
            <button
              className="btn btn-primary"
              onClick={() =>
                onLaunchStudentTrack(activeEnrollment.id, Number(activeEnrollment.current_level) || 1)
              }
            >
              <Zap size={15} /> Play Level 1 to Unlock
            </button>
          ) : null}
        </div>
      </div>

      {vaultBanner && (
        <div
          style={{
            padding: '11px 14px',
            borderRadius: 12,
            background: 'var(--accent-emerald-soft)',
            border: '1px solid rgba(16, 185, 129, 0.45)',
            color: '#6ee7b7',
            fontSize: 13,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={16} /> {vaultBanner}
          </span>
          <button
            type="button"
            className="btn btn-sm"
            style={{ padding: '2px 7px' }}
            onClick={() => setVaultBanner('')}
          >
            <X size={12} />
          </button>
        </div>
      )}

      {/* Admin Reward Catalog Manager (XP Points, Badges, Trophies & Certificates) */}
      {isAdminMode && (
        <div className="card reward-vault-card" style={{ borderColor: 'rgba(245, 158, 11, 0.35)' }}>
          <div className="card-header" style={{ flexWrap: 'wrap' }}>
            <div>
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Crown size={17} color="#fbbf24" /> Admin: Manage XP Points, Badges, Trophies &amp; Certificates
              </h3>
              <p className="card-subtitle">
                Create, edit, or delete XP milestones, achievement badges, arena trophies, and certificate templates
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {['All', 'XP', 'Badge', 'Trophy', 'Certificate'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`btn btn-sm ${catalogFilter === cat ? 'btn-primary' : ''}`}
                  onClick={() => setCatalogFilter(cat)}
                >
                  {cat}
                </button>
              ))}
              <button
                type="button"
                className="btn btn-sm btn-cyan"
                onClick={() =>
                  openNewCatalogModal(catalogFilter === 'All' ? 'XP' : catalogFilter)
                }
              >
                <Plus size={14} /> Create Reward
              </button>
            </div>
          </div>

          <div className="table-wrap">
            <table className="crm-table table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Title &amp; Description</th>
                  <th>Reward Value</th>
                  <th>Unlock Level</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Manage</th>
                </tr>
              </thead>
              <tbody>
                {filteredCatalog.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span
                        className={`badge ${
                          item.category === 'XP'
                            ? 'badge-violet'
                            : item.category === 'Badge'
                            ? 'badge-cyan'
                            : item.category === 'Trophy'
                            ? 'badge-amber'
                            : 'badge-emerald'
                        }`}
                      >
                        {item.category}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: item.color || '#f8fafc' }}>{item.title}</div>
                      {item.description && (
                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                          {item.description}
                        </div>
                      )}
                    </td>
                    <td className="font-mono" style={{ color: '#34d399', fontWeight: 600 }}>
                      {item.reward_value}
                    </td>
                    <td className="font-mono">Level {item.required_level}</td>
                    <td>
                      <span className={`badge ${Number(item.is_active) === 1 ? 'badge-emerald' : 'badge-slate'}`}>
                        {Number(item.is_active) === 1 ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setEditingCatalogItem({ ...item, isNew: false })}
                        >
                          <Edit3 size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDeleteCatalogItem(item)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredCatalog.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: 20 }}>
                      No reward catalog items in this category yet. Click &ldquo;Create Reward&rdquo; above.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Section 1: XP Rewards & Badges */}
      <div className="grid-2">
        <div className="card reward-vault-card">
          <div className="card-header">
            <div>
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Zap size={16} color="#d946ef" /> XP Milestone Rewards
              </h3>
              <p className="card-subtitle">Bonus XP unlocked at major level checkpoints</p>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {xpItems.map((m) => {
              const unlocked = completedLevels >= m.req;
              const serverClaims = rewardsData?.bonus_claims || [];
              const isClaimedServer = Boolean(
                activeEnrollment &&
                  typeof m.id === 'number' &&
                  serverClaims.some(
                    (c) =>
                      Number(c.enrollment_id) === Number(activeEnrollment.id) &&
                      Number(c.catalog_id) === Number(m.id)
                  )
              );
              const isClaimed =
                isClaimedServer ||
                Boolean(activeEnrollment && claimedMilestones[`${activeEnrollment.id}:${m.id}`]);
              const qualifiedStudentsCount = enrollments.filter(
                (e) => (Number(e.completed_levels) || 0) >= m.req
              ).length;

              return (
                <div
                  key={m.id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: unlocked ? 'rgba(139, 92, 246, 0.14)' : 'var(--bg-elevated)',
                    border: unlocked ? `1px solid ${m.color}66` : '1px solid var(--border-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    opacity: isAdminMode || unlocked ? 1 : 0.72,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{m.title}</div>
                    <div className="font-mono" style={{ fontSize: 12, color: m.color }}>
                      {m.xp}
                    </div>
                  </div>
                  {isAdminMode ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                      <span className="badge badge-emerald font-mono" style={{ fontSize: 10.5 }}>
                        {qualifiedStudentsCount} Earned
                      </span>
                      <button
                        type="button"
                        className="btn btn-sm btn-cyan"
                        onClick={() => openEditMilestone(m)}
                      >
                        <Edit3 size={12} /> L{m.req}
                      </button>
                    </div>
                  ) : unlocked ? (
                    isClaimed ? (
                      <span className="badge badge-emerald">
                        <CheckCircle2 size={12} /> Claimed
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => handleClaimMilestone(m)}
                      >
                        <Gift size={13} /> Claim Bonus
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        activeEnrollment &&
                        onLaunchStudentTrack(
                          activeEnrollment.id,
                          Number(activeEnrollment.current_level) || 1
                        )
                      }
                    >
                      Unlock at L{m.req} <ArrowRight size={12} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="card reward-vault-card">
          <div className="card-header">
            <div>
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Medal size={16} color="#22d3ee" /> Badges &amp; Trophies
              </h3>
              <p className="card-subtitle">Collectible engineering badges and arena cups</p>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10, marginBottom: 14 }}>
            {badgeItems.map((b) => {
              const unlocked = completedLevels >= b.req;
              return (
                <div
                  key={b.id}
                  style={{
                    padding: 11,
                    borderRadius: 12,
                    border: unlocked ? `1px solid ${b.color}66` : '1px solid var(--border-subtle)',
                    background: unlocked ? 'rgba(139, 92, 246, 0.12)' : 'var(--bg-elevated)',
                    opacity: unlocked ? 1 : 0.48,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                    <Award size={16} color={unlocked ? b.color : '#6b7280'} />
                    <span className={`badge ${unlocked ? 'badge-emerald' : 'badge-slate'}`} style={{ fontSize: 10, padding: '2px 6px' }}>
                      {unlocked ? 'Earned' : `L${b.req}`}
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 12.5 }}>{b.title}</div>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            {trophyItems.map((tr) => {
              const unlocked =
                (tr.reqLevels > 0 && completedLevels >= tr.reqLevels) ||
                (tr.reqBoss > 0 && playerBossWins >= tr.reqBoss);
              return (
                <div
                  key={tr.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 11,
                    border: unlocked ? `1px solid ${tr.color}66` : '1px solid var(--border-subtle)',
                    background: unlocked ? 'rgba(217, 70, 239, 0.12)' : 'var(--bg-elevated)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    opacity: unlocked ? 1 : 0.5,
                  }}
                >
                  <Trophy size={18} color={unlocked ? tr.color : '#6b7280'} />
                  <div style={{ fontSize: 12, fontWeight: 700 }}>{tr.title}</div>
                </div>
              );
            })}
          </div>

          {certItems.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#22d3ee', display: 'flex', alignItems: 'center', gap: 6 }}>
                <FileBadge2 size={14} /> Official Certificates
              </div>
              {certItems.map((cert) => {
                const reqLvl = Number(cert.required_level) || 25;
                const unlocked = completedLevels >= reqLvl;
                return (
                  <div
                    key={cert.id}
                    style={{
                      padding: '9px 12px',
                      borderRadius: 11,
                      border: unlocked ? `1px solid ${cert.color || '#22d3ee'}66` : '1px solid var(--border-subtle)',
                      background: unlocked ? 'rgba(34, 211, 238, 0.1)' : 'var(--bg-elevated)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      opacity: unlocked ? 1 : 0.65,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 700 }}>{cert.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                        {cert.reward_value} · Unlocks at Level {reqLvl}
                      </div>
                    </div>
                    {isAdminMode || (activeEnrollment && unlocked) ? (
                      <div style={{ display: 'flex', gap: 6 }}>
                        {isAdminMode && (
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => openEditMilestone(cert)}
                          >
                            <Edit3 size={12} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-sm btn-cyan"
                          onClick={() =>
                            setCertificatePreview({
                              name: activeEnrollment?.intern_name || 'Sample Intern',
                              code: activeEnrollment?.intern_code || 'INT-2026-01',
                              track: cert.title,
                              levels: `${completedLevels}/${activeEnrollment?.total_levels || 100}`,
                              xp: activeEnrollment?.total_score || 0,
                              certCode: `CERT-2026-${String(activeEnrollment?.id || 1).padStart(4, '0')}`,
                            })
                          }
                        >
                          <FileBadge2 size={12} /> {isAdminMode ? 'Preview' : 'View'}
                        </button>
                      </div>
                    ) : (
                      <span className="badge badge-slate font-mono" style={{ fontSize: 10 }}>
                        L{reqLvl}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Company Reward KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span>{isAdminMode ? '100/100 Unlocked Rewards' : 'My Unlocked Rewards'}</span>
            <span
              className="kpi-icon"
              style={{ background: 'var(--accent-amber-soft)', color: '#fbbf24' }}
            >
              <Trophy size={18} />
            </span>
          </div>
          <div className="kpi-value">{effectiveSummary.total_rewards}</div>
          <div className="kpi-foot">Auto-unlocked on completing Level 100</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Pending Company Approval</span>
            <span
              className="kpi-icon"
              style={{ background: 'var(--accent-rose-soft)', color: '#fb7185' }}
            >
              <Clock size={18} />
            </span>
          </div>
          <div className="kpi-value">{effectiveSummary.pending_count}</div>
          <div className="kpi-foot">Waiting for Company HR verification</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Approved by Company</span>
            <span
              className="kpi-icon"
              style={{ background: 'var(--accent-cyan-soft)', color: '#22d3ee' }}
            >
              <CheckCircle2 size={18} />
            </span>
          </div>
          <div className="kpi-value">{effectiveSummary.approved_count}</div>
          <div className="kpi-foot">Ready for payout / offer dispatch</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Dispatched Rewards</span>
            <span
              className="kpi-icon"
              style={{ background: 'var(--accent-emerald-soft)', color: '#34d399' }}
            >
              <Send size={18} />
            </span>
          </div>
          <div className="kpi-value">{effectiveSummary.dispatched_count}</div>
          <div className="kpi-foot">Delivered to qualifying students</div>
        </div>
      </div>

      {/* Rewards & Certificates Queue */}
      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Building2 size={17} color="#d946ef" /> Company Rewards &amp; Completion Certificates
            </h3>
            <p className="card-subtitle">
              Players who clear all 100 levels unlock Company Rewards &amp; official certificates
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {['All', 'Unlocked - Pending Approval', 'Approved', 'Dispatched'].map((st) => (
              <button
                key={st}
                className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="table-wrap">
          <table className="crm-table">
            <thead>
              <tr>
                <th>Player</th>
                <th>Completed Quest</th>
                <th>Reward Code &amp; Package</th>
                <th>Company Status</th>
                <th>Approved By</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((rw) => (
                <tr key={rw.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        className="avatar-circle"
                        style={{ background: rw.avatar_color || '#8b5cf6' }}
                      >
                        {getInitials(rw.intern_name)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600 }}>{rw.intern_name}</div>
                        <div className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {rw.intern_code} · {rw.college}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{rw.class_title}</div>
                    <div className="font-mono" style={{ fontSize: 11.5, color: '#34d399' }}>
                      {rw.completed_levels} / {rw.total_levels} Levels · {rw.total_score} XP
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                      <span className="badge badge-amber font-mono">{rw.reward_code}</span>
                      <span className="badge badge-violet">{rw.reward_type}</span>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{rw.reward_title}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                      {rw.company_name} · Value: <strong>{rw.reward_value}</strong>
                    </div>
                  </td>
                  <td>
                    <span className={rewardStatusBadge(rw.status)}>{rw.status}</span>
                    {rw.company_notes && (
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 4, maxWidth: 240 }}>
                        {rw.company_notes}
                      </div>
                    )}
                  </td>
                  <td style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    {rw.approved_by || 'Pending HR'}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      <button
                        className="btn btn-sm btn-cyan"
                        onClick={() =>
                          setCertificatePreview({
                            name: rw.intern_name,
                            code: rw.intern_code,
                            track: rw.class_title,
                            levels: `${rw.completed_levels}/${rw.total_levels}`,
                            xp: rw.total_score,
                            certCode: rw.reward_code,
                          })
                        }
                      >
                        <FileBadge2 size={13} /> Certificate
                      </button>

                      {!isAdminMode && rw.status !== 'Dispatched' && (
                        <button
                          className="btn btn-sm btn-primary"
                          onClick={() => {
                            setClaimingReward(rw);
                            setClaimNote('');
                          }}
                        >
                          <Gift size={13} /> Claim Reward
                        </button>
                      )}

                      {isAdminMode && rw.status === 'Unlocked - Pending Approval' && (
                        <button
                          className="btn btn-sm btn-cyan"
                          onClick={() => handleQuickStatus(rw, 'Approved')}
                        >
                          <CheckCircle2 size={13} /> Approve
                        </button>
                      )}
                      {isAdminMode && rw.status !== 'Dispatched' && (
                        <button
                          className="btn btn-sm btn-primary"
                          onClick={() => handleQuickStatus(rw, 'Dispatched')}
                        >
                          <Send size={13} /> Dispatch
                        </button>
                      )}
                      {isAdminMode && (
                        <button
                          className="btn btn-sm"
                          onClick={() => setEditingReward({ ...rw })}
                          title="Edit reward package / notes"
                        >
                          <Edit3 size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: 28 }}>
                    No rewards in this status yet. Rewards unlock automatically when a player finishes Level 100!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Players Approaching Level 100 (Admin Only) */}
      {isAdminMode && (
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Gift size={16} color="#22d3ee" /> Players Approaching Level 100 Milestone
            </h3>
            <p className="card-subtitle">
              Track challengers climbing toward Level 100 to unlock their Company Reward
            </p>
          </div>
        </div>

        <div className="table-wrap">
          <table className="crm-table">
            <thead>
              <tr>
                <th>Player</th>
                <th>Campaign</th>
                <th>Current Level</th>
                <th>Progress to Reward</th>
                <th>Target Reward</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {approaching.map((row) => {
                const total = Math.max(1, Number(row.total_levels) || 100);
                const done = Number(row.completed_levels) || 0;
                const pct = Math.round((done / total) * 100);
                return (
                  <tr key={row.enrollment_id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div
                          className="avatar-circle"
                          style={{ background: row.avatar_color || '#8b5cf6' }}
                        >
                          {getInitials(row.intern_name)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600 }}>{row.intern_name}</div>
                          <div className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {row.intern_code}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>{row.class_title}</td>
                    <td>
                      <span className="badge badge-cyan font-mono">
                        Level {row.current_level} / {total}
                      </span>
                    </td>
                    <td style={{ minWidth: 160 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                        <span>{done}/{total} done</span>
                        <span className="font-mono">{pct}%</span>
                      </div>
                      <div className="xp-progress-track">
                        <div className="xp-progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </td>
                    <td style={{ fontSize: 12.5, color: '#f0abfc' }}>{row.reward_title}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn btn-sm btn-cyan"
                        onClick={() => onLaunchStudentTrack(row.enrollment_id)}
                      >
                        Open Map <ArrowRight size={13} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {approaching.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: 20 }}>
                    All enrolled players have completed 100/100 levels!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Player Claim Company Reward Modal */}
      {claimingReward && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: 480 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 17, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Gift size={18} color="#d946ef" /> Claim Company Reward
              </h3>
              <button className="btn btn-sm" onClick={() => setClaimingReward(null)}>
                <X size={14} />
              </button>
            </div>
            <div
              style={{
                padding: 14,
                borderRadius: 12,
                background: 'rgba(139, 92, 246, 0.14)',
                border: '1px solid rgba(217, 70, 239, 0.4)',
              }}
            >
              <div className="font-mono" style={{ fontSize: 11.5, color: '#22d3ee', marginBottom: 4 }}>
                {claimingReward.reward_code} · {claimingReward.company_name}
              </div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{claimingReward.reward_title}</div>
              <div style={{ fontSize: 12.5, color: '#f0abfc', marginTop: 4 }}>
                Package Value: <strong>{claimingReward.reward_value}</strong>
              </div>
            </div>
            <form onSubmit={handleSubmitClaim} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="field-label">Delivery / Claim Note (Optional)</label>
                <textarea
                  className="textarea"
                  rows={2}
                  placeholder="Preferred email for PPO / shipping address for Swag Kit..."
                  value={claimNote}
                  onChange={(e) => setClaimNote(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn btn-sm" onClick={() => setClaimingReward(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-sm btn-primary" disabled={saving}>
                  <CheckCircle2 size={14} /> {saving ? 'Submitting...' : 'Confirm Reward Claim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Certificate Modal */}
      {certificatePreview && (
        <div className="modal-backdrop">
          <div
            className="modal-card"
            style={{
              maxWidth: 640,
              borderColor: 'rgba(217, 70, 239, 0.7)',
              background:
                'radial-gradient(circle at top right, rgba(217, 70, 239, 0.18), transparent 45%), linear-gradient(145deg, #111426, #080912)',
              textAlign: 'center',
              padding: 32,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-sm" onClick={() => setCertificatePreview(null)}>
                <X size={14} />
              </button>
            </div>
            <div style={{ display: 'grid', placeItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: 16,
                  background: 'linear-gradient(135deg, #8b5cf6, #d946ef)',
                  display: 'grid',
                  placeItems: 'center',
                  color: '#fff',
                }}
              >
                <FileBadge2 size={30} />
              </div>
              <span className="badge badge-amber font-mono">{certificatePreview.certCode}</span>
              <h2 className="font-gaming" style={{ fontSize: 22 }}>
                CERTIFICATE OF TECHNICAL MASTERY
              </h2>
              <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: 13.5 }}>
                Awarded by EscapeOps Arena to
              </p>
              <div className="font-gaming" style={{ fontSize: 26, color: '#f0abfc', fontWeight: 800 }}>
                {certificatePreview.name}
              </div>
              <div className="font-mono" style={{ fontSize: 12.5, color: '#22d3ee' }}>
                Player ID: {certificatePreview.code} · {certificatePreview.track}
              </div>
              <p style={{ fontSize: 13.5, color: '#e2e8f0', maxWidth: 460 }}>
                For completing <strong>{certificatePreview.levels} Levels</strong> with{' '}
                <strong>{Number(certificatePreview.xp).toLocaleString()} Technical XP</strong>.
              </p>
              <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleDownloadCertificate(certificatePreview)}
                >
                  <Download size={14} /> Download Certificate
                </button>
                <button type="button" className="btn btn-cyan" onClick={() => window.print()}>
                  <Printer size={14} /> Print / Save PDF
                </button>
                <button type="button" className="btn" onClick={() => setCertificatePreview(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Edit / Dispatch Reward Modal */}
      {isAdminMode && editingReward && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 17 }}>
                Manage Company Reward ({editingReward.reward_code})
              </h3>
              <button className="btn btn-sm" onClick={() => setEditingReward(null)}>
                <X size={14} />
              </button>
            </div>
            <form onSubmit={handleSaveModal} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-grid-2">
                <div>
                  <label className="field-label">Fulfillment Status</label>
                  <select
                    className="select"
                    value={editingReward.status}
                    onChange={(e) => setEditingReward({ ...editingReward, status: e.target.value })}
                  >
                    <option value="Unlocked - Pending Approval">Unlocked - Pending Approval</option>
                    <option value="Approved">Approved</option>
                    <option value="Dispatched">Dispatched</option>
                  </select>
                </div>
                <div>
                  <label className="field-label">Reward Type</label>
                  <select
                    className="select"
                    value={editingReward.reward_type}
                    onChange={(e) =>
                      setEditingReward({ ...editingReward, reward_type: e.target.value })
                    }
                  >
                    <option value="PPO Offer">PPO Offer</option>
                    <option value="Cash Bonus">Cash Bonus</option>
                    <option value="Tech Kit & Swag">Tech Kit &amp; Swag</option>
                    <option value="Certificate & Stipend">Certificate &amp; Stipend</option>
                  </select>
                </div>
              </div>
              <div className="form-grid-2">
                <div>
                  <label className="field-label">Reward Title</label>
                  <input
                    className="input"
                    required
                    value={editingReward.reward_title}
                    onChange={(e) =>
                      setEditingReward({ ...editingReward, reward_title: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="field-label">Reward Value</label>
                  <input
                    className="input"
                    required
                    value={editingReward.reward_value}
                    onChange={(e) =>
                      setEditingReward({ ...editingReward, reward_value: e.target.value })
                    }
                  />
                </div>
              </div>
              <div>
                <label className="field-label">Approved / Issued By (Company HR)</label>
                <input
                  className="input"
                  placeholder="e.g. HR & Engineering Lead"
                  value={editingReward.approved_by || ''}
                  onChange={(e) =>
                    setEditingReward({ ...editingReward, approved_by: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="field-label">Company Notes / Dispatch Details</label>
                <textarea
                  className="textarea"
                  rows={3}
                  placeholder="Offer letter reference, bonus payout ID, or swag courier tracking..."
                  value={editingReward.company_notes || ''}
                  onChange={(e) =>
                    setEditingReward({ ...editingReward, company_notes: e.target.value })
                  }
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn" onClick={() => setEditingReward(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Updating...' : 'Save Company Reward'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Create / Edit XP, Badge, Trophy or Certificate Catalog Modal */}
      {isAdminMode && editingCatalogItem && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: 520 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 17 }}>
                {editingCatalogItem.isNew ? 'Create Reward Item' : `Edit ${editingCatalogItem.category}`}
              </h3>
              <button className="btn btn-sm" onClick={() => setEditingCatalogItem(null)}>
                <X size={14} />
              </button>
            </div>
            <form onSubmit={handleSaveCatalogItem} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-grid-2">
                <div>
                  <label className="field-label">Reward Category</label>
                  <select
                    className="select"
                    value={editingCatalogItem.category}
                    onChange={(e) =>
                      setEditingCatalogItem({ ...editingCatalogItem, category: e.target.value })
                    }
                  >
                    <option value="XP">XP Point</option>
                    <option value="Badge">Badge</option>
                    <option value="Trophy">Trophy</option>
                    <option value="Certificate">Certificate</option>
                  </select>
                </div>
                <div>
                  <label className="field-label">Unlock Level (0–100)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    className="input font-mono"
                    required
                    value={editingCatalogItem.required_level}
                    onChange={(e) =>
                      setEditingCatalogItem({
                        ...editingCatalogItem,
                        required_level: Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>
              <div>
                <label className="field-label">Title</label>
                <input
                  className="input"
                  required
                  placeholder="e.g. Architecture Champion Trophy"
                  value={editingCatalogItem.title}
                  onChange={(e) =>
                    setEditingCatalogItem({ ...editingCatalogItem, title: e.target.value })
                  }
                />
              </div>
              <div className="form-grid-2">
                <div>
                  <label className="field-label">Value / Label</label>
                  <input
                    className="input"
                    required
                    placeholder="e.g. +1,000 Bonus XP or Gold Cup"
                    value={editingCatalogItem.reward_value}
                    onChange={(e) =>
                      setEditingCatalogItem({ ...editingCatalogItem, reward_value: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="field-label">Accent Color</label>
                  <select
                    className="select"
                    value={editingCatalogItem.color}
                    onChange={(e) =>
                      setEditingCatalogItem({ ...editingCatalogItem, color: e.target.value })
                    }
                  >
                    <option value="#22d3ee">Cyan (#22d3ee)</option>
                    <option value="#8b5cf6">Violet (#8b5cf6)</option>
                    <option value="#d946ef">Magenta (#d946ef)</option>
                    <option value="#fbbf24">Gold (#fbbf24)</option>
                    <option value="#34d399">Emerald (#34d399)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="field-label">Description</label>
                <input
                  className="input"
                  placeholder="How students earn this reward..."
                  value={editingCatalogItem.description || ''}
                  onChange={(e) =>
                    setEditingCatalogItem({ ...editingCatalogItem, description: e.target.value })
                  }
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setEditingCatalogItem(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingCatalog}>
                  {savingCatalog ? 'Saving...' : 'Save Reward Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
