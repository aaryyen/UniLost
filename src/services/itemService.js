import api from './api.js';

const itemService = {
  reportLostItem: async (data) => {
    const formData = buildFormData(data, 'lost');
    const { data: response } = await api.post('/items', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    return { item: response?.item, report: response?.report, matchedItems: response?.matchedItems || [] };
  },

  reportFoundItem: async (data) => {
    const formData = buildFormData(data, 'found');
    const { data: response } = await api.post('/items', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    return { item: response?.item, report: response?.report, matchedItems: response?.matchedItems || [] };
  },

  getMyItems: async ({ type, status, sort } = {}) => {
    const params = {};
    if (type) params.type = type;
    if (status) params.status = status;
    if (sort) params.sort = sort;

    const { data } = await api.get('/items/me', { params });
    return { items: data.items || [], count: data.count || 0 };
  },

  getClaimOverview: async () => {
    const { data } = await api.get('/items/claim-overview');
    return {
      lostReports: data.lostReports || [],
      matchedReports: data.matchedReports || [],
      unlocked: !!data.unlocked,
      hasLostReport: !!data.hasLostReport,
    };
  },

  getContributorSummary: async () => {
    const { data } = await api.get('/items/contributors');
    return { contributors: data.contributors || [], count: data.count || 0 };
  },

  getAllItems: async ({ category, status, sort } = {}) => {
    const params = {};
    if (category) params.category = category;
    if (status) params.status = status;
    if (sort) params.sort = sort;

    const { data } = await api.get('/items', { params });
    return { items: data.items || [], count: data.count || 0 };
  },

  getItemById: async (id) => {
    const { data } = await api.get(`/items/${id}`);
    return { item: data.item };
  },
};

function buildFormData(data, type) {
  const formData = new FormData();
  formData.append('type', type);

  Object.entries(data).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, value);
    }
  });

  return formData;
}

export default itemService;
