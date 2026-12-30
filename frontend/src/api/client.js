const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Invalid API response (${res.status}): ${text.slice(0, 140)}`);
  }

  if (!res.ok || data?.ok === false) {
    if (res.status >= 500 && !text) {
      throw new Error('PHP backend server is not running on port 8000 (proxy 500).');
    }
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data;
}

export const crmApi = {
  health: () => request('/health'),
  setupDatabase: () => request('/setup', { method: 'POST' }),

  getDashboard: () => request('/dashboard'),

  getInterns: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/interns${qs ? `?${qs}` : ''}`);
  },
  createIntern: (payload) =>
    request('/interns', { method: 'POST', body: JSON.stringify(payload) }),
  updateIntern: (id, payload) =>
    request(`/interns/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteIntern: (id) =>
    request(`/interns/${id}`, { method: 'DELETE' }),
  requestInternDomain: (id, domain) =>
    request(`/interns/${id}/request-domain`, {
      method: 'POST',
      body: JSON.stringify({ domain }),
    }),
  approveInternDomain: (id, payload) =>
    request(`/interns/${id}/approve-domain`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getRooms: () => request('/rooms'),
  getRoom: (id, mode = 'admin') => request(`/rooms/${id}?mode=${mode}`),
  createRoom: (payload) =>
    request('/rooms', { method: 'POST', body: JSON.stringify(payload) }),
  toggleRoom: (id) =>
    request(`/rooms/${id}/toggle`, { method: 'PATCH' }),

  getAttempts: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/attempts${qs ? `?${qs}` : ''}`);
  },
  startAttempt: (payload) =>
    request('/attempts/start', { method: 'POST', body: JSON.stringify(payload) }),
  getAttemptState: (attemptId) => request(`/attempts/${attemptId}`),
  submitStage: (attemptId, payload) =>
    request(`/attempts/${attemptId}/submit`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  useHint: (attemptId) =>
    request(`/attempts/${attemptId}/hint`, { method: 'POST' }),
  updateAttempt: (attemptId, payload) =>
    request(`/attempts/${attemptId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Master 100-Level Packs ("What students will play")
  getLevelPacks: () => request('/level-packs'),
  getLevelPackDetail: (packId) => request(`/level-packs/${packId}`),
  createLevelPack: (payload) =>
    request('/level-packs', { method: 'POST', body: JSON.stringify(payload) }),
  upsertPackLevel: (packId, levelNumber, payload) =>
    request(`/level-packs/${packId}/levels/${levelNumber}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deletePackLevel: (packId, levelNumber) =>
    request(`/level-packs/${packId}/levels/${levelNumber}`, { method: 'DELETE' }),
  deleteLevelPack: (packId) =>
    request(`/level-packs/${packId}`, { method: 'DELETE' }),

  // Admin Classes & 100-Level Curriculum ("Who will play")
  getClasses: () => request('/classes'),
  getClassDetail: (classId) => request(`/classes/${classId}`),
  createClass: (payload) =>
    request('/classes', { method: 'POST', body: JSON.stringify(payload) }),
  assignPackToClass: (classId, packId) =>
    request(`/classes/${classId}/assign-pack`, {
      method: 'POST',
      body: JSON.stringify({ level_pack_id: packId }),
    }),
  toggleClass: (classId) =>
    request(`/classes/${classId}/toggle`, { method: 'PATCH' }),
  deleteClass: (classId) =>
    request(`/classes/${classId}`, { method: 'DELETE' }),
  updateClassLevel: (classId, levelNumber, payload) =>
    request(`/classes/${classId}/levels/${levelNumber}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  enrollStudentsInClass: (classId, payload) =>
    request(`/classes/${classId}/enroll`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  assignClassTask: (classId, payload) =>
    request(`/classes/${classId}/assign-task`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Student 100-Level Progression
  getEnrollments: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/enrollments${qs ? `?${qs}` : ''}`);
  },
  getEnrollmentDetail: (enrollmentId) => request(`/enrollments/${enrollmentId}`),
  assignStudentLevel: (enrollmentId, payload) =>
    request(`/enrollments/${enrollmentId}/assign-level`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  completeClassLevel: (enrollmentId, payload) =>
    request(`/enrollments/${enrollmentId}/complete-level`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  resetEnrollment: (enrollmentId) =>
    request(`/enrollments/${enrollmentId}/reset`, { method: 'POST' }),
  claimBonusXp: (enrollmentId, catalogId) =>
    request(`/enrollments/${enrollmentId}/claim-bonus`, {
      method: 'POST',
      body: JSON.stringify({ catalog_id: catalogId }),
    }),

  // Company Rewards & Catalog (XP, Badges, Trophies, Certificates)
  getRewards: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/rewards${qs ? `?${qs}` : ''}`);
  },
  updateReward: (rewardId, payload) =>
    request(`/rewards/${rewardId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  createRewardCatalogItem: (payload) =>
    request('/reward-catalog', { method: 'POST', body: JSON.stringify(payload) }),
  updateRewardCatalogItem: (id, payload) =>
    request(`/reward-catalog/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteRewardCatalogItem: (id) =>
    request(`/reward-catalog/${id}`, { method: 'DELETE' }),
};
