import React, { useEffect, useState } from 'react';
import {
  Plus,
  GraduationCap,
  Users,
  Gift,
  Power,
  Trash2,
  X,
  Edit3,
  Layers,
  UserPlus,
  ArrowRight,
  Check,
  ClipboardCheck,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Search,
  Sparkles,
} from 'lucide-react';
import { crmApi } from '../api/client';
import { getInitials } from '../utils/format';

const TIER_RANGES = [
  { id: 't1', label: 'Levels 1–25', min: 1, max: 25 },
  { id: 't2', label: 'Levels 26–50', min: 26, max: 50 },
  { id: 't3', label: 'Levels 51–75', min: 51, max: 75 },
  { id: 't4', label: 'Levels 76–100', min: 76, max: 100 },
];

export default function AdminClassesView({
  classes,
  interns,
  onLaunchStudentTrack,
  onRefreshAll,
}) {
  // Two dedicated sections/tabs inside Admin "Levels & Questions":
  // 'levels' = Levels & Questions ("What students will play")
  // 'classes' = Class Directory ("Who will play")
  const [adminSection, setAdminSection] = useState('levels');

  // --- SECTION 1 STATE: Master 100-Level Packs ("What students will play") ---
  const [packs, setPacks] = useState([]);
  const [selectedPackId, setSelectedPackId] = useState(null);
  const [packDetail, setPackDetail] = useState(null);
  const [loadingPack, setLoadingPack] = useState(false);
  const [packTier, setPackTier] = useState('t1');
  const [packSearch, setPackSearch] = useState('');

  const [showCreatePack, setShowCreatePack] = useState(false);
  const [savingPack, setSavingPack] = useState(false);
  const [packForm, setPackForm] = useState({
    title: '',
    category: 'Full-Stack',
    total_levels: 100,
    description: '',
  });

  const [editingPackLevel, setEditingPackLevel] = useState(null);
  const [savingPackLevel, setSavingPackLevel] = useState(false);

  // --- SECTION 2 STATE: Class Directory ("Who will play") ---
  const [showCreateClass, setShowCreateClass] = useState(false);
  const [savingClass, setSavingClass] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [bannerMsg, setBannerMsg] = useState(null);

  const [selectedClassId, setSelectedClassId] = useState(null);
  const [classDetail, setClassDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [assignPackId, setAssignPackId] = useState('');
  const [assigningPack, setAssigningPack] = useState(false);

  const [enrollInternId, setEnrollInternId] = useState('');
  const [enrolling, setEnrolling] = useState(false);

  const [assignModal, setAssignModal] = useState(null);
  const [assigning, setAssigning] = useState(false);

  const [classForm, setClassForm] = useState({
    title: '',
    category: 'Full-Stack',
    instructor_name: 'Arjun Mehta',
    batch: 'Winter-2026-A',
    level_pack_id: '', // empty = defer to Step 3
    company_name: 'EscapeOps Tech Pvt Ltd',
    reward_type: 'PPO Offer',
    reward_title: 'Pre-Placement Offer (PPO) + ₹50,000 Completion Bonus',
    reward_value: '₹50,000 + PPO',
    description: '',
    enroll_intern_ids: [],
  });

  const loadPacks = async (preferredId = null) => {
    try {
      const res = await crmApi.getLevelPacks();
      const list = res.packs || [];
      setPacks(list);
      const nextId =
        preferredId ||
        (selectedPackId && list.some((p) => Number(p.id) === Number(selectedPackId))
          ? selectedPackId
          : list[0]?.id || null);
      if (nextId) {
        setSelectedPackId(nextId);
      }
      return list;
    } catch (err) {
      setBannerMsg({ type: 'error', text: err.message });
      return [];
    }
  };

  const loadPackDetail = async (packId) => {
    if (!packId) return;
    setLoadingPack(true);
    try {
      const res = await crmApi.getLevelPackDetail(packId);
      setPackDetail(res);
    } catch (err) {
      setBannerMsg({ type: 'error', text: err.message });
    } finally {
      setLoadingPack(false);
    }
  };

  const loadClassDetail = async (classId) => {
    if (!classId) return;
    setLoadingDetail(true);
    try {
      const res = await crmApi.getClassDetail(classId);
      setClassDetail(res);
      setAssignPackId(
        res?.class?.level_pack_id
          ? String(res.class.level_pack_id)
          : packs[0]
          ? String(packs[0].id)
          : ''
      );
    } catch (err) {
      setBannerMsg({ type: 'error', text: err.message });
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    loadPacks();
  }, []);

  useEffect(() => {
    if (selectedPackId) {
      loadPackDetail(selectedPackId);
    }
  }, [selectedPackId]);

  useEffect(() => {
    if (!selectedClassId && classes.length > 0) {
      setSelectedClassId(classes[0].id);
    }
  }, [classes, selectedClassId]);

  useEffect(() => {
    if (selectedClassId) {
      loadClassDetail(selectedClassId);
    }
  }, [selectedClassId]);

  useEffect(() => {
    if (!assignPackId && packs.length > 0) {
      setAssignPackId(String(packs[0].id));
    }
  }, [packs, assignPackId]);

  // --- HANDLERS: TAB 1 (Levels & Questions) ---
  const handleCreatePack = async (e) => {
    e.preventDefault();
    setSavingPack(true);
    setBannerMsg(null);
    try {
      const res = await crmApi.createLevelPack(packForm);
      setShowCreatePack(false);
      setPackForm({ title: '', category: 'Full-Stack', total_levels: 100, description: '' });
      const newId = res?.pack?.id;
      await loadPacks(newId);
      if (newId) await loadPackDetail(newId);
      setBannerMsg({
        type: 'success',
        text: `Step 1 complete! "${res?.pack?.title}" created with ${res?.pack?.total_levels || 100} coding levels.`,
      });
    } catch (err) {
      setBannerMsg({ type: 'error', text: err.message });
    } finally {
      setSavingPack(false);
    }
  };

  const handleDeletePack = async (pack) => {
    if (!window.confirm(`Delete 100-level pack "${pack.title}"?`)) return;
    try {
      await crmApi.deleteLevelPack(pack.id);
      if (Number(selectedPackId) === Number(pack.id)) {
        setSelectedPackId(null);
        setPackDetail(null);
      }
      await loadPacks();
      await onRefreshAll();
    } catch (err) {
      setBannerMsg({ type: 'error', text: err.message });
    }
  };

  const handleSavePackLevel = async (e) => {
    e.preventDefault();
    if (!editingPackLevel || !selectedPackId) return;
    setSavingPackLevel(true);
    try {
      await crmApi.upsertPackLevel(selectedPackId, Number(editingPackLevel.level_number), {
        title: editingPackLevel.title,
        challenge_type: editingPackLevel.challenge_type,
        prompt: editingPackLevel.prompt,
        code_snippet: editingPackLevel.code_snippet,
        hint_text: editingPackLevel.hint_text,
        expected_answer: editingPackLevel.expected_answer,
        points: Number(editingPackLevel.points) || 50,
      });
      setEditingPackLevel(null);
      await loadPackDetail(selectedPackId);
      await loadPacks(selectedPackId);
      setBannerMsg({
        type: 'success',
        text: `Saved Level ${editingPackLevel.level_number} question inside "${packDetail?.pack?.title}".`,
      });
    } catch (err) {
      setBannerMsg({ type: 'error', text: err.message });
    } finally {
      setSavingPackLevel(false);
    }
  };

  const handleDeletePackLevel = async (lvl) => {
    if (!selectedPackId) return;
    if (!window.confirm(`Delete Level ${lvl.level_number} ("${lvl.title}") from this pack?`)) return;
    try {
      await crmApi.deletePackLevel(selectedPackId, Number(lvl.level_number));
      await loadPackDetail(selectedPackId);
      await loadPacks(selectedPackId);
      setBannerMsg({
        type: 'success',
        text: `Deleted Level ${lvl.level_number} from "${packDetail?.pack?.title}".`,
      });
    } catch (err) {
      setBannerMsg({ type: 'error', text: err.message });
    }
  };

  // --- HANDLERS: TAB 2 (Class Directory) ---
  const toggleCreateStudent = (internId) => {
    setClassForm((prev) => {
      const exists = prev.enroll_intern_ids.includes(internId);
      return {
        ...prev,
        enroll_intern_ids: exists
          ? prev.enroll_intern_ids.filter((id) => id !== internId)
          : [...prev.enroll_intern_ids, internId],
      };
    });
  };

  const handleCreateClass = async (e) => {
    e.preventDefault();
    setSavingClass(true);
    setErrorMsg('');
    setBannerMsg(null);
    try {
      const payload = {
        ...classForm,
        level_pack_id: classForm.level_pack_id ? Number(classForm.level_pack_id) : null,
        defer_levels: !classForm.level_pack_id,
      };
      const res = await crmApi.createClass(payload);
      setShowCreateClass(false);
      setClassForm({
        title: '',
        category: 'Full-Stack',
        instructor_name: 'Arjun Mehta',
        batch: 'Winter-2026-A',
        level_pack_id: '',
        company_name: 'EscapeOps Tech Pvt Ltd',
        reward_type: 'PPO Offer',
        reward_title: 'Pre-Placement Offer (PPO) + ₹50,000 Completion Bonus',
        reward_value: '₹50,000 + PPO',
        description: '',
        enroll_intern_ids: [],
      });
      await onRefreshAll();
      if (res?.class?.id) {
        setSelectedClassId(res.class.id);
        await loadClassDetail(res.class.id);
      }
      setBannerMsg({
        type: 'success',
        text: payload.level_pack_id
          ? `Class "${res?.class?.title}" created & 100 levels assigned!`
          : `Step 2 complete! Class "${res?.class?.title}" created — now assign an existing 100-level pack in Step 3.`,
      });
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSavingClass(false);
    }
  };

  const handleAssignPackToClass = async (e) => {
    e.preventDefault();
    if (!selectedClassId || !assignPackId) return;
    setAssigningPack(true);
    setBannerMsg(null);
    try {
      const res = await crmApi.assignPackToClass(selectedClassId, Number(assignPackId));
      setClassDetail(res);
      await loadPacks();
      await onRefreshAll();
      setBannerMsg({
        type: 'success',
        text: `Step 3 complete! Assigned "${res?.class?.level_pack_title}" (${res?.levels?.length || 100} levels) to "${res?.class?.title}".`,
      });
    } catch (err) {
      setBannerMsg({ type: 'error', text: err.message });
    } finally {
      setAssigningPack(false);
    }
  };

  const handleToggleClass = async (cls) => {
    try {
      await crmApi.toggleClass(cls.id);
      await onRefreshAll();
      if (Number(selectedClassId) === Number(cls.id)) {
        await loadClassDetail(cls.id);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteClass = async (cls) => {
    if (!window.confirm(`Delete class "${cls.title}"?`)) return;
    try {
      await crmApi.deleteClass(cls.id);
      if (Number(selectedClassId) === Number(cls.id)) {
        setSelectedClassId(null);
        setClassDetail(null);
      }
      await onRefreshAll();
      await loadPacks();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleEnrollStudent = async (e) => {
    e.preventDefault();
    if (!selectedClassId || !enrollInternId) return;
    setEnrolling(true);
    setBannerMsg(null);
    try {
      await crmApi.enrollStudentsInClass(selectedClassId, {
        intern_id: Number(enrollInternId),
      });
      setEnrollInternId('');
      await loadClassDetail(selectedClassId);
      await onRefreshAll();
      setBannerMsg({
        type: 'success',
        text: 'Step 4 complete! Student enrolled into Level 1 (sequential unlock L1 → L2 → ... → L100 active).',
      });
    } catch (err) {
      setBannerMsg({ type: 'error', text: err.message });
    } finally {
      setEnrolling(false);
    }
  };

  const enrolledIds = new Set((classDetail?.enrollments || []).map((e) => Number(e.intern_id)));
  const availableStudents = interns.filter((i) => !enrolledIds.has(Number(i.id)));

  const packTierRange = TIER_RANGES.find((t) => t.id === packTier) || TIER_RANGES[0];
  const visiblePackLevels = (packDetail?.levels || []).filter((l) => {
    const num = Number(l.level_number);
    if (num < packTierRange.min || num > packTierRange.max) return false;
    const q = packSearch.trim().toLowerCase();
    if (!q) return true;
    return `${num} ${l.title} ${l.prompt} ${l.challenge_type}`.toLowerCase().includes(q);
  });

  const findTemplateForLevel = (lvlNum) =>
    (classDetail?.levels || []).find((l) => Number(l.level_number) === Number(lvlNum)) || {};

  const openAssignForStudent = (enr, preferredLevel = null) => {
    const lvlNum = Number(preferredLevel || enr.current_level || 1);
    const tpl = findTemplateForLevel(lvlNum);
    setAssignModal({
      mode: 'student',
      enrollment_id: enr.id,
      student_label: `${enr.intern_name} (${enr.intern_code})`,
      level_number: lvlNum,
      task_title: tpl.title || `Level ${lvlNum} Task`,
      task_type: tpl.challenge_type || 'Bug Fix',
      task_prompt: tpl.prompt || '',
      code_snippet: tpl.code_snippet || '',
      hint_text: tpl.hint_text || '',
      expected_answer: tpl.expected_answer || '',
      points: Number(tpl.points) || 50,
      due_date: '',
      assigned_by: classDetail?.class?.instructor_name || 'Admin',
    });
  };

  const handleAssignLevelChange = (newLvlNum) => {
    const tpl = findTemplateForLevel(newLvlNum);
    setAssignModal((prev) => ({
      ...prev,
      level_number: Number(newLvlNum),
      task_title: tpl.title || prev.task_title,
      task_type: tpl.challenge_type || prev.task_type,
      task_prompt: tpl.prompt || prev.task_prompt,
      code_snippet: tpl.code_snippet || prev.code_snippet,
      hint_text: tpl.hint_text || prev.hint_text,
      expected_answer: tpl.expected_answer || prev.expected_answer,
      points: Number(tpl.points) || prev.points,
    }));
  };

  const handleSubmitAssign = async (e) => {
    e.preventDefault();
    if (!assignModal || !selectedClassId) return;
    setAssigning(true);
    try {
      await crmApi.assignStudentLevel(assignModal.enrollment_id, {
        level_number: Number(assignModal.level_number),
        task_title: assignModal.task_title,
        task_type: assignModal.task_type,
        task_prompt: assignModal.task_prompt,
        code_snippet: assignModal.code_snippet,
        hint_text: assignModal.hint_text,
        expected_answer: assignModal.expected_answer,
        points: Number(assignModal.points),
        due_date: assignModal.due_date || null,
        assigned_by: assignModal.assigned_by || 'Admin',
      });
      setAssignModal(null);
      await loadClassDetail(selectedClassId);
      await onRefreshAll();
    } catch (err) {
      alert(err.message);
    } finally {
      setAssigning(false);
    }
  };

  const classLevelsCount = classDetail?.levels?.length || 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* TWO SEPARATE ADMIN TABS: Levels & Questions ("What") vs Class Directory ("Who") */}
      <div className="card" style={{ padding: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }} role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={adminSection === 'levels'}
              className={`btn ${adminSection === 'levels' ? 'btn-primary' : ''}`}
              style={{ padding: '10px 18px', fontSize: 13.5 }}
              onClick={() => setAdminSection('levels')}
            >
              <BookOpen size={16} />
              <span>1. Levels &amp; Questions</span>
              <span className="badge badge-cyan font-mono" style={{ fontSize: 10 }}>
                What Students Play · {packs.length} Packs
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={adminSection === 'classes'}
              className={`btn ${adminSection === 'classes' ? 'btn-primary' : ''}`}
              style={{ padding: '10px 18px', fontSize: 13.5 }}
              onClick={() => setAdminSection('classes')}
            >
              <Users size={16} />
              <span>2. Class Directory</span>
              <span className="badge badge-amber font-mono" style={{ fontSize: 10 }}>
                Who Will Play · {classes.length} Classes
              </span>
            </button>
          </div>

          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className="badge badge-violet">Step 1: Create 100 Levels</span>
            <span className="badge badge-slate">→ Step 2: Create Class</span>
            <span className="badge badge-slate">→ Step 3: Assign 100 Levels</span>
            <span className="badge badge-slate">→ Step 4–6: Enroll &amp; Monitor</span>
          </div>
        </div>
      </div>

      {bannerMsg && (
        <div
          className="card"
          style={{
            padding: '12px 16px',
            borderColor:
              bannerMsg.type === 'error'
                ? 'rgba(244, 63, 94, 0.5)'
                : 'rgba(16, 185, 129, 0.5)',
            background:
              bannerMsg.type === 'error'
                ? 'rgba(244, 63, 94, 0.12)'
                : 'rgba(16, 185, 129, 0.12)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            {bannerMsg.type === 'error' ? (
              <AlertCircle size={16} color="#fda4af" />
            ) : (
              <CheckCircle2 size={16} color="#34d399" />
            )}
            <span>{bannerMsg.text}</span>
          </span>
          <button type="button" className="btn btn-sm" onClick={() => setBannerMsg(null)}>
            <X size={12} />
          </button>
        </div>
      )}

      {/* =================================================================
          SECTION 1: LEVELS & QUESTIONS ("What students will play")
         ================================================================= */}
      {adminSection === 'levels' && (
        <div key="admin-levels-tab" className="view-transition">
          <div className="card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Layers size={17} color="#22d3ee" /> Step 1: 100 Coding Levels &amp; Questions Bank
                </h3>
                <p className="card-subtitle">
                  <strong>Levels &amp; Questions = What students will play.</strong> First create a
                  100-level coding set and customize any challenge before assigning it to a Class.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button className="btn btn-primary" onClick={() => setShowCreatePack(true)}>
                  <Plus size={15} /> Create 100 Coding Levels
                </button>
                <button className="btn btn-cyan" onClick={() => setAdminSection('classes')}>
                  Next: Class Directory <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Master 100-Level Packs Grid */}
          <div className="grid-rooms">
            {packs.map((pack) => {
              const isSelected = Number(selectedPackId) === Number(pack.id);
              return (
                <div
                  key={pack.id}
                  className="card"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    cursor: 'pointer',
                    borderColor: isSelected ? 'var(--accent-cyan)' : undefined,
                    boxShadow: isSelected ? '0 0 0 1px rgba(34, 211, 238, 0.45)' : undefined,
                  }}
                  onClick={() => setSelectedPackId(pack.id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="font-mono" style={{ fontSize: 12, color: '#22d3ee' }}>
                      {pack.pack_code}
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <span className="badge badge-violet">{pack.item_count} Levels</span>
                      <span className="badge badge-emerald">
                        {pack.assigned_classes_count} Class{pack.assigned_classes_count === 1 ? '' : 'es'}
                      </span>
                    </div>
                  </div>
                  <div>
                    <h3 style={{ fontSize: 15.5, marginBottom: 4 }}>{pack.title}</h3>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      Track: {pack.category}
                    </div>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0, lineHeight: 1.45 }}>
                    {pack.description}
                  </p>
                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: 10,
                      borderTop: '1px solid var(--border-subtle)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      className="btn btn-sm btn-cyan"
                      onClick={() => {
                        setAssignPackId(String(pack.id));
                        setAdminSection('classes');
                      }}
                    >
                      Assign to Class <ArrowRight size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDeletePack(pack)}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected Pack 100 Questions Table */}
          {packDetail?.pack && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <h4 style={{ fontSize: 15, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Sparkles size={15} color="#d946ef" />
                    {packDetail.pack.title} — Coding Challenges ({packDetail.levels?.length || 0} Levels)
                  </h4>
                  <p className="card-subtitle">
                    Review or customize any Level 1–100 question, code snippet, hint, and answer key
                  </p>
                </div>

                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  {loadingPack && <span className="badge badge-slate">Loading...</span>}
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() =>
                      setEditingPackLevel({
                        level_number: Math.min(100, (packDetail.levels?.length || 0) + 1),
                        title: '',
                        challenge_type: 'Bug Fix',
                        prompt: '',
                        code_snippet: '',
                        hint_text: '',
                        expected_answer: '',
                        points: 50,
                      })
                    }
                  >
                    <Plus size={13} /> Add / Replace Level
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {TIER_RANGES.map((tr) => (
                    <button
                      key={tr.id}
                      type="button"
                      className={`btn btn-sm ${packTier === tr.id ? 'btn-primary' : ''}`}
                      onClick={() => setPackTier(tr.id)}
                    >
                      {tr.label}
                    </button>
                  ))}
                </div>
                <div style={{ position: 'relative', minWidth: 220 }}>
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
                    placeholder="Filter levels..."
                    value={packSearch}
                    onChange={(e) => setPackSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="table-wrap">
                <table className="crm-table table">
                  <thead>
                    <tr>
                      <th>Level</th>
                      <th>Coding Question &amp; Hint</th>
                      <th>Type</th>
                      <th>Answer Key</th>
                      <th>XP</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visiblePackLevels.map((lvl) => (
                      <tr key={lvl.id}>
                        <td className="font-mono" style={{ fontWeight: 700, color: '#22d3ee' }}>
                          L{lvl.level_number}
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{lvl.title}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                            {lvl.prompt}
                          </div>
                          {lvl.hint_text && (
                            <div style={{ fontSize: 11, color: '#c4b5fd', marginTop: 3 }}>
                              Hint: {lvl.hint_text}
                            </div>
                          )}
                        </td>
                        <td>
                          <span className="badge badge-violet">{lvl.challenge_type}</span>
                        </td>
                        <td className="font-mono" style={{ color: '#fbbf24' }}>
                          {lvl.expected_answer}
                        </td>
                        <td className="font-mono" style={{ color: '#34d399' }}>
                          +{lvl.points}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => setEditingPackLevel({ ...lvl })}
                            >
                              <Edit3 size={13} /> Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              onClick={() => handleDeletePackLevel(lvl)}
                              title={`Delete Level ${lvl.level_number}`}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================
          SECTION 2: CLASS DIRECTORY ("Who will play" - Steps 2 to 6)
         ================================================================= */}
      {adminSection === 'classes' && (
        <div key="admin-classes-tab" className="view-transition">
          <div className="card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <GraduationCap size={18} color="#fbbf24" /> Steps 2–6: Class Directory (Who Will Play)
                </h3>
                <p className="card-subtitle">
                  Create a Class, assign an existing 100-Level Pack, enroll students into Level 1,
                  and monitor sequential unlock progress (L1 → L2 → ... → L100).
                </p>
              </div>
              <button className="btn btn-primary" onClick={() => setShowCreateClass(true)}>
                <Plus size={15} /> Step 2: Create New Class
              </button>
            </div>
          </div>

          {/* Class Cards */}
          <div className="grid-rooms">
            {classes.map((cls) => {
              const isSelected = Number(selectedClassId) === Number(cls.id);
              const isActive = Number(cls.is_active) === 1;
              const hasLevels = Number(cls.level_count) > 0;
              return (
                <div
                  key={cls.id}
                  className="card"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    cursor: 'pointer',
                    borderColor: isSelected ? 'var(--accent-cyan)' : undefined,
                    boxShadow: isSelected ? '0 0 0 1px rgba(6, 182, 212, 0.35)' : undefined,
                  }}
                  onClick={() => setSelectedClassId(cls.id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span className="font-mono" style={{ fontSize: 12, color: '#22d3ee' }}>
                      {cls.class_code}
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <span className={`badge ${hasLevels ? 'badge-violet' : 'badge-amber'}`}>
                        {hasLevels ? `${cls.level_count} Levels` : 'Needs 100 Levels'}
                      </span>
                      <span className={`badge ${isActive ? 'badge-emerald' : 'badge-slate'}`}>
                        {isActive ? 'Active' : 'Paused'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 style={{ fontSize: 16, marginBottom: 4 }}>{cls.title}</h3>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {cls.category} · Mentor: {cls.instructor_name} · Batch {cls.batch}
                    </div>
                    {cls.level_pack_title && (
                      <div style={{ fontSize: 11.5, color: '#22d3ee', marginTop: 4 }}>
                        Pack: {cls.level_pack_title}
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: 'rgba(245, 158, 11, 0.08)',
                      border: '1px solid rgba(245, 158, 11, 0.25)',
                      fontSize: 12,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#fbbf24', fontWeight: 600 }}>
                      <Gift size={14} /> 100/100 Reward ({cls.company_name})
                    </div>
                    <div style={{ color: '#fde68a', marginTop: 3 }}>{cls.reward_title}</div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 12,
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Users size={14} color="#22d3ee" /> {cls.enrolled_count} enrolled
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <GraduationCap size={14} color="#34d399" /> {cls.completed_students} cleared 100/100
                    </span>
                  </div>

                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: 10,
                      borderTop: '1px solid var(--border-subtle)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      className={`btn btn-sm ${isActive ? 'btn-amber' : 'btn-primary'}`}
                      onClick={() => handleToggleClass(cls)}
                    >
                      <Power size={13} /> {isActive ? 'Pause' : 'Activate'}
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDeleteClass(cls)}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected Class Workflow: Step 3 (Assign 100 Levels) -> Step 4 (Enroll Students) -> Step 5/6 (Monitor) */}
          {classDetail?.class && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="card-header" style={{ marginBottom: 0 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                    <span className="badge badge-cyan">{classDetail.class.class_code}</span>
                    <span className={`badge ${classLevelsCount > 0 ? 'badge-emerald' : 'badge-amber'}`}>
                      {classLevelsCount > 0
                        ? `✓ ${classLevelsCount} Levels Ready (${classDetail.class.level_pack_title || 'Custom'})`
                        : '⚠ Step 3 Needed: Assign 100 Levels'}
                    </span>
                    <span className="badge badge-amber">
                      Reward: {classDetail.class.reward_type} ({classDetail.class.reward_value})
                    </span>
                  </div>
                  <h3 className="card-title" style={{ fontSize: 17 }}>
                    {classDetail.class.title}
                  </h3>
                  <p className="card-subtitle">{classDetail.class.description}</p>
                </div>
                {loadingDetail && <span className="badge badge-slate">Refreshing...</span>}
              </div>

              {/* Step 3: Assign Existing 100 Coding Levels to This Class */}
              <form
                onSubmit={handleAssignPackToClass}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 10,
                  alignItems: 'center',
                  padding: 14,
                  borderRadius: 12,
                  background: classLevelsCount === 0
                    ? 'rgba(245, 158, 11, 0.12)'
                    : 'rgba(139, 92, 246, 0.12)',
                  border: classLevelsCount === 0
                    ? '1px solid rgba(245, 158, 11, 0.45)'
                    : '1px solid rgba(139, 92, 246, 0.35)',
                }}
              >
                <Layers size={16} color="#22d3ee" />
                <strong style={{ fontSize: 13 }}>Step 3 · Assign Existing 100 Coding Levels:</strong>
                <select
                  className="select"
                  style={{ flex: 1, minWidth: 250 }}
                  value={assignPackId}
                  onChange={(e) => setAssignPackId(e.target.value)}
                >
                  <option value="">Select a 100-Level Pack from Levels &amp; Questions...</option>
                  {packs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.pack_code} — {p.title} ({p.item_count} Levels)
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="btn btn-sm btn-primary"
                  disabled={assigningPack || !assignPackId}
                >
                  {assigningPack
                    ? 'Assigning 100 Levels...'
                    : classLevelsCount > 0
                    ? 'Re-Assign 100 Levels Pack'
                    : 'Assign 100 Levels to Class'}
                </button>
              </form>

              {/* Step 4: Enroll Students Bar */}
              <form
                onSubmit={handleEnrollStudent}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 10,
                  alignItems: 'center',
                  padding: 14,
                  borderRadius: 12,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <UserPlus size={16} color="#34d399" />
                <strong style={{ fontSize: 13 }}>Step 4 · Enroll Student into Level 1:</strong>
                <select
                  className="select"
                  style={{ flex: 1, minWidth: 240 }}
                  value={enrollInternId}
                  onChange={(e) => setEnrollInternId(e.target.value)}
                >
                  <option value="">
                    {availableStudents.length === 0
                      ? 'All directory students are already enrolled'
                      : 'Select student to enroll...'}
                  </option>
                  {availableStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.intern_code} — {s.full_name} ({s.track})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="btn btn-sm btn-primary"
                  disabled={enrolling || !enrollInternId || classLevelsCount === 0}
                  title={classLevelsCount === 0 ? 'Assign 100 levels in Step 3 first' : ''}
                >
                  {enrolling ? 'Enrolling...' : 'Enroll Student'}
                </button>
              </form>

              {/* Steps 5 & 6: Enrolled Students Sequential Progress Monitor */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                  <h4 style={{ fontSize: 14, margin: 0 }}>
                    Steps 5 &amp; 6 · Student Progress Monitor ({classDetail.enrollments?.length || 0} Enrolled)
                  </h4>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    Sequential Unlock: Completing Level 1 auto-unlocks Level 2 → ... → Level {classDetail.class.total_levels}
                  </span>
                </div>

                <div className="table-wrap">
                  <table className="crm-table table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Current Unlocked Level</th>
                        <th>100-Level Progress</th>
                        <th>Score</th>
                        <th>Company Reward</th>
                        <th style={{ textAlign: 'right' }}>Admin Monitor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(classDetail.enrollments || []).map((enr) => {
                        const total = Math.max(1, Number(classDetail.class.total_levels) || 100);
                        const done = Number(enr.completed_levels) || 0;
                        const pct = Math.round((done / total) * 100);
                        return (
                          <tr key={enr.id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <div
                                  className="avatar-circle"
                                  style={{ background: enr.avatar_color || '#10b981' }}
                                >
                                  {getInitials(enr.intern_name)}
                                </div>
                                <div>
                                  <div style={{ fontWeight: 600 }}>{enr.intern_name}</div>
                                  <div className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                    {enr.intern_code} · {enr.track}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td>
                              {enr.status === 'Completed' ? (
                                <span className="badge badge-emerald">All {total} Levels Cleared</span>
                              ) : (
                                <div>
                                  <span className="badge badge-cyan font-mono">
                                    Level {enr.current_level} Unlocked
                                  </span>
                                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                                    {enr.current_task_title || `Level ${enr.current_level} Ready`}
                                  </div>
                                </div>
                              )}
                            </td>
                            <td style={{ minWidth: 165 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                                <span>
                                  {done} / {total} Levels
                                </span>
                                <span className="font-mono">{pct}%</span>
                              </div>
                              <div className="progress-track">
                                <div className="progress-fill" style={{ width: `${pct}%` }} />
                              </div>
                            </td>
                            <td className="font-mono" style={{ fontWeight: 700, color: '#34d399' }}>
                              {enr.total_score} XP
                            </td>
                            <td>
                              {enr.reward_status ? (
                                <span
                                  className={`badge ${
                                    enr.reward_status === 'Dispatched'
                                      ? 'badge-emerald'
                                      : 'badge-amber'
                                  }`}
                                >
                                  {enr.reward_status}
                                </span>
                              ) : (
                                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                  Unlocks at Level {total}
                                </span>
                              )}
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                {enr.status !== 'Completed' && classLevelsCount > 0 && (
                                  <button
                                    className="btn btn-sm btn-primary"
                                    onClick={() => openAssignForStudent(enr)}
                                  >
                                    <ClipboardCheck size={13} /> Assign L{enr.current_level} Question
                                  </button>
                                )}
                                <button
                                  className="btn btn-sm btn-cyan"
                                  onClick={() => onLaunchStudentTrack(enr.id)}
                                >
                                  Inspect <ArrowRight size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {(classDetail.enrollments || []).length === 0 && (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: 20 }}>
                            No students enrolled yet. Use Step 4 above to enroll a student into Level 1.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL: Step 1 Create 100 Coding Levels Pack */}
      {showCreatePack && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: 540 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 18 }}>Step 1 · Create 100 Coding Levels Pack</h3>
              <button className="btn btn-sm" onClick={() => setShowCreatePack(false)}>
                <X size={14} />
              </button>
            </div>
            <form onSubmit={handleCreatePack} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <div>
                <label className="field-label">Level Pack Title</label>
                <input
                  className="input"
                  required
                  placeholder="e.g. React & Node 100 Coding Levels"
                  value={packForm.title}
                  onChange={(e) => setPackForm({ ...packForm, title: e.target.value })}
                />
              </div>
              <div className="form-grid-2">
                <div>
                  <label className="field-label">Skill Category / Track</label>
                  <input
                    className="input"
                    required
                    value={packForm.category}
                    onChange={(e) => setPackForm({ ...packForm, category: e.target.value })}
                  />
                </div>
                <div>
                  <label className="field-label">Total Coding Levels</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    className="input font-mono"
                    value={packForm.total_levels}
                    onChange={(e) =>
                      setPackForm({ ...packForm, total_levels: Number(e.target.value) })
                    }
                  />
                </div>
              </div>
              <div>
                <label className="field-label">Description</label>
                <textarea
                  className="textarea"
                  rows={2}
                  placeholder="What coding skills & challenges are inside these 100 levels..."
                  value={packForm.description}
                  onChange={(e) => setPackForm({ ...packForm, description: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn" onClick={() => setShowCreatePack(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingPack}>
                  {savingPack
                    ? 'Generating 100 Levels...'
                    : `Create ${packForm.total_levels} Coding Levels`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit / Create Level Question inside Pack */}
      {editingPackLevel && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 17 }}>
                Configure Coding Level #{editingPackLevel.level_number}
              </h3>
              <button className="btn btn-sm" onClick={() => setEditingPackLevel(null)}>
                <X size={14} />
              </button>
            </div>
            <form onSubmit={handleSavePackLevel} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-grid-2" style={{ gridTemplateColumns: '110px 1fr' }}>
                <div>
                  <label className="field-label">Level #</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    className="input font-mono"
                    required
                    value={editingPackLevel.level_number}
                    onChange={(e) =>
                      setEditingPackLevel({ ...editingPackLevel, level_number: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="field-label">Challenge Title</label>
                  <input
                    className="input"
                    required
                    placeholder="e.g. Level 1: Strict Identity Operator"
                    value={editingPackLevel.title}
                    onChange={(e) =>
                      setEditingPackLevel({ ...editingPackLevel, title: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div>
                  <label className="field-label">Challenge Type</label>
                  <select
                    className="select"
                    value={editingPackLevel.challenge_type}
                    onChange={(e) =>
                      setEditingPackLevel({ ...editingPackLevel, challenge_type: e.target.value })
                    }
                  >
                    <option value="Bug Fix">Bug Fix</option>
                    <option value="Output Trace">Output Trace</option>
                    <option value="SQL Repair">SQL Repair</option>
                    <option value="Security Lock">Security Lock</option>
                    <option value="System Design">System Design</option>
                  </select>
                </div>
                <div>
                  <label className="field-label">XP Points</label>
                  <input
                    type="number"
                    min={10}
                    className="input font-mono"
                    value={editingPackLevel.points}
                    onChange={(e) =>
                      setEditingPackLevel({ ...editingPackLevel, points: e.target.value })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="field-label">Question / Prompt</label>
                <textarea
                  className="textarea"
                  rows={2}
                  required
                  value={editingPackLevel.prompt}
                  onChange={(e) =>
                    setEditingPackLevel({ ...editingPackLevel, prompt: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="field-label">Code Snippet</label>
                <textarea
                  className="textarea font-mono"
                  rows={3}
                  value={editingPackLevel.code_snippet}
                  onChange={(e) =>
                    setEditingPackLevel({ ...editingPackLevel, code_snippet: e.target.value })
                  }
                />
              </div>
              <div className="form-grid-2">
                <div>
                  <label className="field-label">Expected Answer</label>
                  <input
                    className="input font-mono"
                    required
                    value={editingPackLevel.expected_answer}
                    onChange={(e) =>
                      setEditingPackLevel({
                        ...editingPackLevel,
                        expected_answer: e.target.value,
                      })
                    }
                  />
                </div>
                <div>
                  <label className="field-label">Hint</label>
                  <input
                    className="input"
                    required
                    value={editingPackLevel.hint_text}
                    onChange={(e) =>
                      setEditingPackLevel({ ...editingPackLevel, hint_text: e.target.value })
                    }
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn" onClick={() => setEditingPackLevel(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingPackLevel}>
                  {savingPackLevel ? 'Saving...' : 'Save Level Question'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Step 2 Create Class */}
      {showCreateClass && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: 680 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 18 }}>Step 2 · Create New Class</h3>
              <button className="btn btn-sm" onClick={() => setShowCreateClass(false)}>
                <X size={14} />
              </button>
            </div>
            {errorMsg && <div className="badge badge-rose">{errorMsg}</div>}
            <form onSubmit={handleCreateClass} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <div className="form-grid-2">
                <div>
                  <label className="field-label">Class Title</label>
                  <input
                    className="input"
                    required
                    placeholder="e.g. Batch A · Full-Stack Cohort"
                    value={classForm.title}
                    onChange={(e) => setClassForm({ ...classForm, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="field-label">Category / Track</label>
                  <input
                    className="input"
                    required
                    value={classForm.category}
                    onChange={(e) => setClassForm({ ...classForm, category: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div>
                  <label className="field-label">Instructor / Admin Name</label>
                  <input
                    className="input"
                    required
                    value={classForm.instructor_name}
                    onChange={(e) =>
                      setClassForm({ ...classForm, instructor_name: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="field-label">Batch</label>
                  <input
                    className="input"
                    required
                    value={classForm.batch}
                    onChange={(e) => setClassForm({ ...classForm, batch: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="field-label">
                  Step 3 Option · Assign Existing 100 Coding Levels Pack
                </label>
                <select
                  className="select"
                  value={classForm.level_pack_id}
                  onChange={(e) => setClassForm({ ...classForm, level_pack_id: e.target.value })}
                >
                  <option value="">-- Create Class First, Assign 100 Levels in Step 3 --</option>
                  {packs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.pack_code} — {p.title} ({p.item_count} Levels)
                    </option>
                  ))}
                </select>
              </div>

              <div
                style={{
                  padding: 12,
                  borderRadius: 12,
                  background: 'rgba(245, 158, 11, 0.08)',
                  border: '1px solid rgba(245, 158, 11, 0.28)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#fbbf24' }}>
                  Company Reward Package (Auto-Unlocked on 100/100 Completion)
                </div>
                <div className="form-grid-2">
                  <div>
                    <label className="field-label">Company Name</label>
                    <input
                      className="input"
                      required
                      value={classForm.company_name}
                      onChange={(e) =>
                        setClassForm({ ...classForm, company_name: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="field-label">Reward Type</label>
                    <select
                      className="select"
                      value={classForm.reward_type}
                      onChange={(e) =>
                        setClassForm({ ...classForm, reward_type: e.target.value })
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
                      value={classForm.reward_title}
                      onChange={(e) =>
                        setClassForm({ ...classForm, reward_title: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="field-label">Reward Value</label>
                    <input
                      className="input"
                      required
                      placeholder="e.g. ₹50,000 + PPO"
                      value={classForm.reward_value}
                      onChange={(e) =>
                        setClassForm({ ...classForm, reward_value: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="field-label">Class Description</label>
                <textarea
                  className="textarea"
                  rows={2}
                  placeholder="Describe who plays in this class..."
                  value={classForm.description}
                  onChange={(e) => setClassForm({ ...classForm, description: e.target.value })}
                />
              </div>

              <div>
                <label className="field-label">
                  Optional · Enroll Students Now ({classForm.enroll_intern_ids.length} selected)
                </label>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 6,
                    maxHeight: 110,
                    overflowY: 'auto',
                    padding: 8,
                    borderRadius: 10,
                    background: 'var(--bg-code)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {interns.map((s) => {
                    const checked = classForm.enroll_intern_ids.includes(s.id);
                    return (
                      <button
                        type="button"
                        key={s.id}
                        className={`btn btn-sm ${checked ? 'btn-primary' : ''}`}
                        onClick={() => toggleCreateStudent(s.id)}
                      >
                        {checked && <Check size={12} />} {s.full_name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn" onClick={() => setShowCreateClass(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingClass}>
                  {savingClass ? 'Creating Class...' : 'Create Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Customize Single Student Level Task */}
      {assignModal && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: 640 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: 17 }}>Assign Level Question to Intern</h3>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  Intern: {assignModal.student_label}
                </div>
              </div>
              <button className="btn btn-sm" onClick={() => setAssignModal(null)}>
                <X size={14} />
              </button>
            </div>

            <form onSubmit={handleSubmitAssign} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-grid-2">
                <div>
                  <label className="field-label">Level Number (1–{classDetail?.class?.total_levels || 100})</label>
                  <input
                    type="number"
                    min={1}
                    max={classDetail?.class?.total_levels || 100}
                    className="input font-mono"
                    required
                    value={assignModal.level_number}
                    onChange={(e) => handleAssignLevelChange(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label">Assigned By</label>
                  <input
                    className="input"
                    required
                    value={assignModal.assigned_by}
                    onChange={(e) =>
                      setAssignModal({ ...assignModal, assigned_by: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div>
                  <label className="field-label">Task Title</label>
                  <input
                    className="input"
                    required
                    value={assignModal.task_title}
                    onChange={(e) => setAssignModal({ ...assignModal, task_title: e.target.value })}
                  />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <div style={{ flex: 1 }}>
                    <label className="field-label">Task Type</label>
                    <select
                      className="select"
                      value={assignModal.task_type}
                      onChange={(e) => setAssignModal({ ...assignModal, task_type: e.target.value })}
                    >
                      <option value="Bug Fix">Bug Fix</option>
                      <option value="Output Trace">Output Trace</option>
                      <option value="SQL Repair">SQL Repair</option>
                      <option value="Security Lock">Security Lock</option>
                      <option value="System Design">System Design</option>
                    </select>
                  </div>
                  <div style={{ width: 90 }}>
                    <label className="field-label">XP</label>
                    <input
                      type="number"
                      min={10}
                      className="input font-mono"
                      value={assignModal.points}
                      onChange={(e) => setAssignModal({ ...assignModal, points: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="field-label">Task Prompt</label>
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

              <div className="form-grid-2" style={{ gridTemplateColumns: '1fr 1fr 150px' }}>
                <div>
                  <label className="field-label">Expected Answer</label>
                  <input
                    className="input font-mono"
                    required
                    value={assignModal.expected_answer}
                    onChange={(e) =>
                      setAssignModal({ ...assignModal, expected_answer: e.target.value })
                    }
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
                <div>
                  <label className="field-label">Due Date</label>
                  <input
                    type="date"
                    className="input"
                    value={assignModal.due_date}
                    onChange={(e) => setAssignModal({ ...assignModal, due_date: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn" onClick={() => setAssignModal(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={assigning}>
                  <ClipboardCheck size={14} />{' '}
                  {assigning ? 'Saving...' : `Save Level ${assignModal.level_number} Task`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
