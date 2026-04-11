import api from './api.js';

const claimService = {
  submitClaim: async ({ itemId, reportId, answers = [] }) => {
    const { data } = await api.post('/claims', { itemId, reportId, answers });
    return { claim: data.claim };
  },

  getMyClaims: async () => {
    const { data } = await api.get('/claims/me');
    return { claims: data.claims || [], count: data.count || 0 };
  },

  getAllClaims: async ({ status } = {}) => {
    const params = {};
    if (status) params.status = status;

    const { data } = await api.get('/claims', { params });
    return { claims: data.claims || [], count: data.count || 0 };
  },

  approveClaim: async (claimId) => {
    const { data } = await api.put(`/claims/${claimId}/approve`);
    return { success: data.success, claim: data.claim };
  },

  rejectClaim: async (claimId) => {
    const { data } = await api.put(`/claims/${claimId}/reject`);
    return { success: data.success, claim: data.claim };
  },
};

export default claimService;
