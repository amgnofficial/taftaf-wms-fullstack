const rawApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');
const API_URL = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;

export function getToken() {
  return localStorage.getItem('taftaf_token');
}

export function setAuthStorage(token, user) {
  localStorage.setItem('taftaf_token', token);
  localStorage.setItem('taftaf_user', JSON.stringify(user));
}

export function clearAuthStorage() {
  localStorage.removeItem('taftaf_token');
  localStorage.removeItem('taftaf_user');
}

export function getStoredUser() {
  const raw = localStorage.getItem('taftaf_user');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function apiRequest(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || 'Une erreur est survenue.');
    error.status = response.status;
    throw error;
  }

  return data;
}
