// ─── Item Service ─────────────────────────────────────────────────────────────
// All calls go to the real Express backend via the centralised axios instance.

import api from './api.js';

const itemService = {
  /**
   * Report a lost item (with optional image).
   * POST /api/items   multipart/form-data
   */
  reportLostItem: async (data) => {
    const formData = _buildFormData(data, 'lost');
    const { data: res } = await api.post('/items', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return { item: res.item };
  },

  /**
   * Report a found item (with optional image).
   * POST /api/items   multipart/form-data
   */
  reportFoundItem: async (data) => {
    const formData = _buildFormData(data, 'found');
    const { data: res } = await api.post('/items', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return { item: res.item };
  },

  /**
   * Get AI match suggestions for an item.
   * POST /api/items/match
   * @param {string} itemId   — currently sends an empty embedding as placeholder
   */
  getMatches: async (itemId) => {
    // Placeholder: pass an empty embedding until the AI pipeline is ready.
    const { data } = await api.post('/items/match', { embedding: [] });
    return { matches: data.matches || [] };
  },

  /**
   * Get all items reported by the logged-in user.
   * GET /api/items  (filtered client-side from full list)
   */
  getUserItems: async (userId) => {
    const { data } = await api.get('/items');
    const items = userId
      ? data.items.filter((i) => i.reportedBy?._id === userId || i.reportedBy?.id === userId)
      : data.items;
    return { items };
  },

  /**
   * Get all items (admin / dashboard).
   * GET /api/items
   */
  getAllItems: async ({ category, status, sort } = {}) => {
    const params = {};
    if (category) params.category = category;
    if (status)   params.status   = status;
    if (sort)     params.sort     = sort;
    const { data } = await api.get('/items', { params });
    return { items: data.items, count: data.count };
  },

  /**
   * Get all items of a specific type.
   * GET /api/items/type/:type
   */
  getItemsByType: async (type) => {
    const { data } = await api.get(`/items/type/${type}`);
    return { items: data.items, count: data.count };
  },

  /**
   * Get a single item by ID.
   * GET /api/items/:id
   */
  getItemById: async (id) => {
    const { data } = await api.get(`/items/${id}`);
    return { item: data.item };
  },

  /**
   * Get dashboard analytics from stored items.
   * Aggregated client-side from GET /api/items for now.
   */
  getAnalytics: async () => {
    const { data } = await api.get('/items');
    const items = data.items || [];
    const lost     = items.filter((i) => i.type === 'lost').length;
    const found    = items.filter((i) => i.type === 'found').length;
    const claimed  = items.filter((i) => i.status === 'claimed' || i.status === 'returned').length;
    const total    = items.length || 1;
    return {
      itemsReported: total,
      matchesFound: found,
      claimsVerified: claimed,
      recoveryRate: Math.round((claimed / total) * 100),
      lostCount: lost,
      foundCount: found,
    };
  },
};

// ─── Helper ───────────────────────────────────────────────────────────────────
function _buildFormData(data, type) {
  const fd = new FormData();
  fd.append('type', type);
  Object.entries(data).forEach(([key, val]) => {
    if (val !== undefined && val !== null) {
      // 'image' field may be a File object
      fd.append(key, val);
    }
  });
  return fd;
}

export default itemService;
