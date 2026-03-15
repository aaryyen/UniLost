// ─── Claim Service ────────────────────────────────────────────────────────────
// All calls go to the real Express backend via the centralised axios instance.

import api from './api.js';

const claimService = {
  /**
   * Submit a new ownership claim.
   * POST /api/claims
   * @param {{ itemId, answers }} data
   */
  submitClaim: async ({ itemId, answers = [] }) => {
    const { data } = await api.post('/claims', { itemId, answers });
    return { claim: data.claim };
  },

  /**
   * Get all claims submitted by the current user.
   * GET /api/claims  — filtered client-side by userId
   */
  getUserClaims: async (userId) => {
    const { data } = await api.get('/claims');
    const claims = userId
      ? data.claims.filter(
          (c) => c.userId?._id === userId || c.userId?.id === userId
        )
      : data.claims;
    return { claims };
  },

  /**
   * Get all claims (admin view).
   * GET /api/claims
   */
  getAllClaims: async ({ status } = {}) => {
    const params = {};
    if (status) params.status = status;
    const { data } = await api.get('/claims', { params });
    return { claims: data.claims, count: data.count };
  },

  /**
   * Approve a claim (admin).
   * PUT /api/claims/:id/approve
   */
  approveClaim: async (claimId) => {
    const { data } = await api.put(`/claims/${claimId}/approve`);
    return { success: data.success, claim: data.claim };
  },

  /**
   * Reject a claim (admin).
   * PUT /api/claims/:id/reject
   */
  rejectClaim: async (claimId) => {
    const { data } = await api.put(`/claims/${claimId}/reject`);
    return { success: data.success, claim: data.claim };
  },
};

export default claimService;
