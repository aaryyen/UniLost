import axios from 'axios';

// ─── Centralized Axios Instance ───────────────────────────────────────────────
function normalizeApiBaseUrl(value) {
  const rawBaseUrl = (value || 'http://localhost:5000').replace(/\/+$/, '');

  if (rawBaseUrl.endsWith('/api')) {
    return rawBaseUrl;
  }

  return `${rawBaseUrl}/api`;
}

export const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ─── Request Interceptor — attach auth token ──────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('unilost_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Response Interceptor — handle 401 globally ───────────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('unilost_token');
      localStorage.removeItem('unilost_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
