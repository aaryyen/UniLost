import api, { API_BASE_URL } from './api.js';

const CLAIM_CACHE_KEY = 'unilost_claim_cache_v1';
const CLAIMS_ENDPOINT = '/claims';

function normalizeEntityId(value) {
  if (!value) {
    return '';
  }

  return String(value?._id || value?.id || value);
}

function normalizeClaim(claim = {}) {
  return {
    ...claim,
    id: normalizeEntityId(claim.id || claim._id),
    _id: normalizeEntityId(claim._id || claim.id),
    lostReportId: normalizeEntityId(claim.lostReportId),
    foundReportId: normalizeEntityId(claim.foundReportId),
    claimerId: normalizeEntityId(claim.claimerId || claim.userId),
    finderId: normalizeEntityId(claim.finderId),
    status: claim.status || 'pending',
  };
}

function readClaimCache() {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(CLAIM_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(normalizeClaim) : [];
  } catch {
    return [];
  }
}

function writeClaimCache(claims) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(CLAIM_CACHE_KEY, JSON.stringify(claims.map(normalizeClaim)));
}

function upsertCachedClaim(claim) {
  const normalizedClaim = normalizeClaim(claim);
  const currentClaims = readClaimCache();
  const nextClaims = currentClaims.filter((entry) => normalizeEntityId(entry.id) !== normalizedClaim.id);
  nextClaims.unshift(normalizedClaim);
  writeClaimCache(nextClaims);
  return normalizedClaim;
}

function filterClaimsForUser(claims = [], userId) {
  if (!userId) {
    return claims.map(normalizeClaim);
  }

  return claims
    .map(normalizeClaim)
    .filter((claim) => !claim.claimerId || claim.claimerId === String(userId));
}

const claimService = {
  submitClaim: async ({
    lostReportId,
    foundReportId,
    finderId,
    proofText,
    custodyType = 'finder',
  }) => {
    console.log('Submitting to:', CLAIMS_ENDPOINT);
    console.log('API URL:', `${API_BASE_URL}${CLAIMS_ENDPOINT}`);

    const { data } = await api.post(CLAIMS_ENDPOINT, {
      lostReportId,
      foundReportId,
      finderId,
      proofText,
      custodyType,
    });

    return { claim: upsertCachedClaim(data.claim) };
  },

  getMyClaims: async ({ userId } = {}) => {
    try {
      const { data } = await api.get(CLAIMS_ENDPOINT, {
        params: userId ? { claimerId: userId } : {},
      });
      const claims = filterClaimsForUser(data.claims || [], userId);
      writeClaimCache(claims);
      return { claims, count: claims.length };
    } catch (primaryError) {
      try {
        const { data } = await api.get('/claims/me');
        const claims = filterClaimsForUser(data.claims || [], userId);
        writeClaimCache(claims);
        return { claims, count: claims.length };
      } catch {
        const cachedClaims = filterClaimsForUser(readClaimCache(), userId);
        return { claims: cachedClaims, count: cachedClaims.length, fallback: true, error: primaryError };
      }
    }
  },

  getAllClaims: async ({ status } = {}) => {
    const params = {};
    if (status) params.status = status;

    const { data } = await api.get(CLAIMS_ENDPOINT, { params });
    return { claims: data.claims || [], count: data.count || 0 };
  },

  approveClaim: async (claimId) => {
    const { data } = await api.patch(`/claims/${claimId}/accept`);
    return { success: data.success, claim: upsertCachedClaim(data.claim) };
  },

  rejectClaim: async (claimId) => {
    const { data } = await api.patch(`/claims/${claimId}/reject`);
    return { success: data.success, claim: upsertCachedClaim(data.claim) };
  },
};

export default claimService;
