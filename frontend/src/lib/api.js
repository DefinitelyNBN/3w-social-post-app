/**
 * Thin fetch wrapper around the Express API.
 *
 * BASE is empty in development so requests go to /api and Vite's proxy
 * forwards them; in production VITE_API_URL points at the Render deployment.
 */
const RAW_BASE = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
// Requests below already start with /api, so a VITE_API_URL that ends in /api
// (an easy mistake) is accepted too instead of producing /api/api/...
const BASE = RAW_BASE.replace(/\/api$/, '');

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path, { method = 'GET', body, token } = {}) {
  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new ApiError(data?.error || `Request failed (${response.status})`, response.status);
  }
  return data;
}

export const api = {
  signup: (payload) => request('/api/auth/signup', { method: 'POST', body: payload }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
  me: (token) => request('/api/auth/me', { token }),

  listPosts: ({ cursor, limit = 10, token } = {}) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (cursor) params.set('cursor', cursor);
    return request(`/api/posts?${params.toString()}`, { token });
  },
  createPost: (payload, token) => request('/api/posts', { method: 'POST', body: payload, token }),
  toggleLike: (postId, token) => request(`/api/posts/${postId}/like`, { method: 'POST', token }),
  addComment: (postId, text, token) =>
    request(`/api/posts/${postId}/comments`, { method: 'POST', body: { text }, token }),
};
