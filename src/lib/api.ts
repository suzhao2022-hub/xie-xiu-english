const BASE = '';

// Token key: admin_token for admin pages, user_token for frontend
function getToken(): string | null {
  return localStorage.getItem('user_token') || localStorage.getItem('admin_token');
}

async function apiFetch(path: string, options?: RequestInit) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...options?.headers as Record<string, string>,
  };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, { headers, ...options });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'API request failed');
  }
  return res.json();
}

export const api = {
  // Config
  getConfig: () => apiFetch('/api/config'),
  saveConfig: (config: object) => apiFetch('/api/config', { method: 'POST', body: JSON.stringify(config) }),
  testAi: (config?: object) => apiFetch('/api/config/test-ai', { method: 'POST', body: JSON.stringify(config || {}) }),
  testTts: (config?: object) => apiFetch('/api/config/test-tts', { method: 'POST', body: JSON.stringify(config || {}) }),

  // Articles
  generateArticle: (params: { level: string; topic: string; wordCount: number }) =>
    apiFetch('/api/articles/generate', { method: 'POST', body: JSON.stringify(params) }),
  getArticles: () => apiFetch('/api/articles'),
  getArticle: (id: string) => apiFetch(`/api/articles/${id}`),
  updateArticleStep: (id: string, step: number) =>
    apiFetch(`/api/articles/${id}/step`, { method: 'PUT', body: JSON.stringify({ step }) }),
  deleteArticle: (id: string) => apiFetch(`/api/articles/${id}`, { method: 'DELETE' }),
  createArticleManual: (data: object) =>
    apiFetch('/api/articles/manual', { method: 'POST', body: JSON.stringify(data) }),

  // Words
  getWords: () => apiFetch('/api/words'),
  addWord: (word: object) => apiFetch('/api/words', { method: 'POST', body: JSON.stringify(word) }),
  updateWord: (id: string, updates: object) =>
    apiFetch(`/api/words/${id}`, { method: 'PUT', body: JSON.stringify(updates) }),
  deleteWord: (id: string) => apiFetch(`/api/words/${id}`, { method: 'DELETE' }),
  reviewWord: (id: string, result: 'forgot' | 'remembered') =>
    apiFetch(`/api/words/${id}/review`, { method: 'POST', body: JSON.stringify({ result }) }),
  getRecommendedWords: (level?: string) => {
    const query = level ? `?level=${level}` : '';
    return apiFetch(`/api/words/recommended${query}`);
  },
  copyRecommendedWords: (wordIds: string[]) =>
    apiFetch('/api/words/copy', { method: 'POST', body: JSON.stringify({ wordIds }) }),

  // Stats
  getStats: () => apiFetch('/api/stats'),
  updateStats: (updates: object) => apiFetch('/api/stats', { method: 'POST', body: JSON.stringify(updates) }),
  getStatsDaily: () => apiFetch('/api/stats/daily'),

  // Auth
  login: (username: string, password: string) =>
    apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  register: (username: string, password: string) =>
    apiFetch('/api/auth/register', { method: 'POST', body: JSON.stringify({ username, password }) }),
  logout: () => apiFetch('/api/auth/logout', { method: 'POST' }),
  getMe: () => apiFetch('/api/auth/me'),
  changePassword: (username: string, oldPassword: string, newPassword: string) =>
    apiFetch('/api/auth/change-password', { method: 'POST', body: JSON.stringify({ username, oldPassword, newPassword }) }),

  // Check-in
  checkin: () => apiFetch('/api/checkin', { method: 'POST' }),
  getCheckinStatus: () => apiFetch('/api/checkin/status'),

  // Listening
  getListeningTracks: (level?: string) => {
    const query = level ? `?level=${level}` : '';
    return apiFetch(`/api/listening${query}`);
  },
  getListeningTrack: (id: string) => apiFetch(`/api/listening/${id}`),
  deleteListeningTrack: (id: string) => apiFetch(`/api/listening/${id}`, { method: 'DELETE' }),

  // Logs
  getLogs: (params?: { type?: string; limit?: number; offset?: number }) => {
    const query = new URLSearchParams();
    if (params?.type) query.set('type', params.type);
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.offset) query.set('offset', String(params.offset));
    return apiFetch(`/api/logs?${query.toString()}`);
  },
  clearLogs: () => apiFetch('/api/logs', { method: 'DELETE' }),

  // Announcements
  getAnnouncements: () => apiFetch('/api/announcements'),
  getActiveAnnouncements: () => fetch('/api/announcements/active').then(r => r.json()),
  createAnnouncement: (data: { title: string; content: string }) =>
    apiFetch('/api/announcements', { method: 'POST', body: JSON.stringify(data) }),
  updateAnnouncement: (id: string, data: object) =>
    apiFetch(`/api/announcements/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAnnouncement: (id: string) =>
    apiFetch(`/api/announcements/${id}`, { method: 'DELETE' }),

  // Admin - Dashboard & Users
  getAdminDashboard: () => apiFetch('/api/admin/dashboard'),
  getAdminUsers: () => apiFetch('/api/admin/users'),

  // Admin - Words
  getAdminWords: (params?: { level?: string; search?: string; user_id?: string }) => {
    const query = new URLSearchParams();
    if (params?.level) query.set('level', params.level);
    if (params?.search) query.set('search', params.search);
    if (params?.user_id) query.set('user_id', params.user_id);
    return apiFetch(`/api/admin/words?${query.toString()}`);
  },
  addAdminWord: (data: object) => apiFetch('/api/admin/words', { method: 'POST', body: JSON.stringify(data) }),
  batchImportWords: (words: object[]) =>
    apiFetch('/api/admin/words/batch', { method: 'POST', body: JSON.stringify({ words }) }),
  generateWords: (params: { topic: string; level: string; count: number }) =>
    apiFetch('/api/admin/generate-words', { method: 'POST', body: JSON.stringify(params) }),
  deleteAdminWord: (id: string) => apiFetch(`/api/admin/words/${id}`, { method: 'DELETE' }),

  // Admin - Articles
  getAdminArticles: () => apiFetch('/api/admin/articles'),
  deleteAdminArticle: (id: string) => apiFetch(`/api/admin/articles/${id}`, { method: 'DELETE' }),
};
