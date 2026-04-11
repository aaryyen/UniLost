// ─── Auth Service ─────────────────────────────────────────────────────────────
// All calls go to the real Express backend via the centralised axios instance.

import api from './api.js';

const authService = {
  /**
   * Login with email + password.
   * POST /api/auth/login
   * @returns {{ user, token }}
   */
  login: async ({ email, password }) => {
    const { data } = await api.post('/auth/login', { email, password });
    return { user: data.user, token: data.token };
  },

  /**
   * Register a new user.
   * POST /api/auth/register
   * @returns {{ user, token }}
   */
  register: async ({ name, email, collegeId, studentId, mobile, password }) => {
    const { data } = await api.post('/auth/register', {
      name,
      email,
      // SignupPage uses `studentId`; backend model field is `collegeId`
      collegeId: collegeId || studentId,
      // mobile is optional in the signup form; provide a placeholder so backend validation passes
      mobile: mobile || 'Not provided',
      password,
    });
    return { user: data.user, token: data.token };
  },

  /**
   * Logout — no backend call needed; token is just dropped client-side.
   */
  logout: async () => {
    return { success: true };
  },

  /**
   * Fetch the authenticated user's profile.
   * GET /api/auth/profile  (requires Bearer token — injected by interceptor)
   */
  getProfile: async () => {
    const { data } = await api.get('/auth/profile');
    return { user: data.user };
  },

  getUsers: async () => {
    const { data } = await api.get('/auth/users');
    return { users: data.users || [], count: data.count || 0 };
  },
};

export default authService;
