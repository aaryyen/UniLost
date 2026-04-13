const STORAGE_KEY = 'unilost_profile_preferences_v2';
const CLAIM_THRESHOLD = 52;

export const BADGE_LIBRARY = [
  {
    id: 'verified-finder',
    label: 'Verified Finder',
    description: 'Awarded after 5 reports are submitted.',
    unlockedBy: (stats) => stats.reportsSubmitted >= 5,
  },
  {
    id: 'top-contributor',
    label: 'Top Contributor',
    description: 'Awarded after 10 reports are submitted.',
    unlockedBy: (stats) => stats.reportsSubmitted >= 10,
  },
  {
    id: 'campus-hero',
    label: 'Campus Hero',
    description: 'Awarded after 3 items are returned or 3 claims are approved.',
    unlockedBy: (stats) => stats.itemsReturned >= 3 || stats.claimsCompleted >= 3,
  },
];

export const CREDIT_USE_CASES = [
  'Library extensions',
  'Facility bookings',
  'Small fine reductions',
];

function sanitizeStore(value) {
  if (!value || typeof value !== 'object') {
    return { profiles: {} };
  }

  return {
    profiles: value.profiles && typeof value.profiles === 'object' ? value.profiles : {},
  };
}

export function normalizeUserId(user) {
  return user?._id || user?.id || null;
}

export function normalizeEntityId(value) {
  if (!value) {
    return '';
  }

  return String(value?._id || value?.id || value);
}

function normalizeText(value = '') {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenSet(value) {
  return new Set(
    normalizeText(value)
      .split(' ')
      .filter((token) => (token?.length || 0) > 2),
  );
}

function overlapScore(left, right) {
  const leftTokens = tokenSet(left);
  const rightTokens = tokenSet(right);

  if (!leftTokens.size || !rightTokens.size) {
    return 0;
  }

  const shared = ([...leftTokens].filter((token) => rightTokens.has(token)) || []).length;
  return shared / Math.max(leftTokens.size, rightTokens.size);
}

function daysBetween(left, right) {
  if (!left || !right) {
    return 0;
  }

  const diff = Math.abs(new Date(left).getTime() - new Date(right).getTime());
  return diff / (1000 * 60 * 60 * 24);
}

export function resolveItemDate(item) {
  return item?.date || item?.createdAt || item?.updatedAt || null;
}

export function getMatchScore(report, candidate) {
  const titleScore = overlapScore(report?.title, candidate?.title);
  const descriptionScore = overlapScore(report?.description, candidate?.description);
  const locationScore = overlapScore(report?.location, candidate?.location);
  const categoryScore = report?.category && candidate?.category && report.category === candidate.category ? 1 : 0;
  const dateGap = daysBetween(resolveItemDate(report), resolveItemDate(candidate));
  const freshnessScore = Math.max(0, 1 - Math.min(dateGap, 14) / 14);

  const weighted = (
    (titleScore * 0.32)
    + (descriptionScore * 0.26)
    + (locationScore * 0.16)
    + (categoryScore * 0.16)
    + (freshnessScore * 0.1)
  );

  return Math.round(weighted * 100);
}

export function getMatchLabel(score) {
  if (score >= 85) return 'High confidence';
  if (score >= 68) return 'Strong signal';
  if (score >= CLAIM_THRESHOLD) return 'Possible match';
  return 'Low confidence';
}

export function loadExperienceStore() {
  if (typeof window === 'undefined') {
    return { profiles: {} };
  }

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return sanitizeStore(stored ? JSON.parse(stored) : null);
  } catch {
    return { profiles: {} };
  }
}

export function saveExperienceStore(store) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizeStore(store)));
}

function getStoredProfile(store, userId) {
  return sanitizeStore(store)?.profiles?.[userId] || {};
}

export function getUserPreferences(store, user) {
  const userId = normalizeUserId(user);
  if (!userId) {
    return {};
  }

  return getStoredProfile(store, userId);
}

export function updateUserPreferences(store, user, updates) {
  const userId = normalizeUserId(user);
  if (!userId) {
    return sanitizeStore(store);
  }

  const currentStore = sanitizeStore(store);
  const currentProfile = getStoredProfile(currentStore, userId);

  return {
    ...currentStore,
    profiles: {
      ...currentStore.profiles,
      [userId]: {
        ...currentProfile,
        ...updates,
      },
    },
  };
}

export function buildUserStats({ items = [], claims = [], userId }) {
  const scopedItems = items.filter((item) => {
    const ownerId = item?.reportedBy?._id || item?.reportedBy?.id || item?.reportedBy;
    return String(ownerId) === String(userId);
  });
  const scopedClaims = claims.filter((claim) => {
    const claimUserId = claim?.claimerId?._id
      || claim?.claimerId?.id
      || claim?.claimerId
      || claim?.userId?._id
      || claim?.userId?.id
      || claim?.userId;
    return !claimUserId || String(claimUserId) === String(userId);
  });

  const lostReports = ((scopedItems || []).filter((item) => item.type === 'lost') || []).length;
  const foundReports = ((scopedItems || []).filter((item) => item.type === 'found') || []).length;
  const itemsReturned = ((scopedItems || []).filter((item) => item.type === 'found' && ['claimed', 'returned'].includes(item.status)) || []).length;
  const claimsCompleted = ((scopedClaims || []).filter((claim) => claim.status === 'completed') || []).length;

  return {
    reportsSubmitted: (scopedItems || []).length,
    lostReports,
    foundReports,
    claimsSubmitted: (scopedClaims || []).length,
    claimsCompleted,
    itemsReturned,
    campusCredits: (foundReports * 15) + (claimsCompleted * 25),
  };
}

export function getEarnedBadges(stats = {}) {
  return BADGE_LIBRARY.filter((badge) => badge.unlockedBy(stats));
}

function resolveFeaturedBadge(featuredBadgeId, badges) {
  return badges.find((badge) => badge.id === featuredBadgeId) || badges[0] || null;
}

export function getUserExperience(store, user, stats = {}) {
  const preferences = getUserPreferences(store, user);
  const badges = getEarnedBadges(stats);
  const featuredBadge = resolveFeaturedBadge(preferences.featuredBadgeId, badges);

  return {
    meta: {
      userId: normalizeUserId(user),
      name: user?.name || 'Campus Member',
      email: user?.email || '',
      collegeId: user?.collegeId || '',
      role: user?.role || 'user',
    },
    preferences,
    stats,
    campusCredits: stats.campusCredits || 0,
    badges,
    featuredBadge,
  };
}

export function selectClaimContext({
  lostReports = [],
  matchedReports = [],
  selectedReportId = null,
  selectedMatchId = null,
  selectedItemId = null,
}) {
  const safeLostReports = Array.isArray(lostReports) ? lostReports : [];
  const safeMatchedReports = Array.isArray(matchedReports) ? matchedReports : [];

  const selectedReport = (
    safeMatchedReports.find((report) => report.id === selectedReportId)
    || safeLostReports.find((report) => report.id === selectedReportId)
    || safeMatchedReports[0]
    || safeLostReports[0]
    || null
  );

  let selectedMatch = null;
  if (selectedReport) {
    selectedMatch = (
      selectedReport.matches?.find((match) => match.id === selectedMatchId || match.id === selectedItemId)
      || selectedReport.matches?.[0]
      || null
    );
  }

  return {
    lostReports: safeLostReports,
    matchedReports: safeMatchedReports,
    selectedReport,
    selectedMatch,
    hasLostReport: (safeLostReports || []).length > 0,
    unlocked: (safeMatchedReports || []).length > 0,
  };
}

export function buildClaimMatchKey(lostReportId, foundReportId) {
  const lostId = normalizeEntityId(lostReportId);
  const foundId = normalizeEntityId(foundReportId);

  if (!lostId || !foundId) {
    return '';
  }

  return `${lostId}::${foundId}`;
}

export function indexClaimsByMatch(claims = []) {
  return claims.reduce((index, claim) => {
    const key = buildClaimMatchKey(claim?.lostReportId, claim?.foundReportId);
    if (key) {
      index.set(key, claim);
    }
    return index;
  }, new Map());
}

export function findClaimForMatch(claimIndex, lostReportId, foundReportId) {
  if (!(claimIndex instanceof Map)) {
    return null;
  }

  return claimIndex.get(buildClaimMatchKey(lostReportId, foundReportId)) || null;
}

export function getClaimStatusMeta(status = 'pending') {
  switch (status) {
    case 'accepted':
      return {
        label: 'Claim accepted',
        badgeClass: 'badge-green',
        description: 'Your claim has been accepted. Contact details are now shared in the claim flow.',
      };
    case 'completed':
      return {
        label: 'Item received',
        badgeClass: 'badge-blue',
        description: 'This claim is complete and the item has been marked as received.',
      };
    case 'rejected':
      return {
        label: 'Rejected',
        badgeClass: 'badge-red',
        description: 'This claim was rejected. Review the details and wait for a new match if needed.',
      };
    case 'pending':
    default:
      return {
        label: 'Claim pending',
        badgeClass: 'badge-yellow',
        description: 'Your claim has already been submitted and is waiting for review.',
      };
  }
}

export function getOpenPathForItem(item) {
  const itemId = item?._id || item?.id;
  if (!itemId) {
    return '/history';
  }

  return item?.type === 'lost' ? `/claim?reportId=${itemId}` : `/history?itemId=${itemId}`;
}

export function buildLeaderboard({ contributors = [], currentUser, store }) {
  const withProfiles = contributors.map((entry) => {
    const stats = {
      reportsSubmitted: entry.reportsSubmitted || 0,
      lostReports: entry.lostReports || 0,
      foundReports: entry.foundReports || 0,
      claimsSubmitted: entry.claimsSubmitted || 0,
      claimsCompleted: entry.claimsCompleted || 0,
      itemsReturned: entry.itemsReturned || 0,
      campusCredits: entry.campusCredits || 0,
    };
    const userLike = {
      id: entry.userId,
      name: entry.name,
      email: entry.email,
      collegeId: entry.collegeId,
      role: entry.role,
    };

    return {
      ...entry,
      profile: getUserExperience(store, userLike, stats),
    };
  });

  const categories = {
    returned: {
      id: 'returned',
      label: 'Most items returned',
      rows: [...withProfiles]
        .sort((left, right) => right.itemsReturned - left.itemsReturned || left.name.localeCompare(right.name))
        .map((entry, index) => ({ ...entry, rank: index + 1, score: entry.itemsReturned })),
    },
    claims: {
      id: 'claims',
      label: 'Most claims completed',
      rows: [...withProfiles]
        .sort((left, right) => right.claimsCompleted - left.claimsCompleted || left.name.localeCompare(right.name))
        .map((entry, index) => ({ ...entry, rank: index + 1, score: entry.claimsCompleted })),
    },
  };

  const currentUserId = normalizeUserId(currentUser);

  return {
    categories,
    currentUserRanks: {
      returned: categories.returned.rows.find((entry) => entry.userId === currentUserId) || null,
      claims: categories.claims.rows.find((entry) => entry.userId === currentUserId) || null,
    },
    profilesById: Object.fromEntries(withProfiles.map((entry) => [entry.userId, entry.profile])),
  };
}

export function getProfileView({
  profileId,
  currentUser,
  store,
  contributorSummary = [],
  currentStats = {},
}) {
  const currentUserId = normalizeUserId(currentUser);

  if (!profileId || profileId === currentUserId) {
    return {
      userId: currentUserId,
      name: currentUser?.name || 'Campus Member',
      role: currentUser?.role || 'user',
      editable: true,
      profile: getUserExperience(store, currentUser, currentStats),
    };
  }

  const contributor = contributorSummary.find((entry) => entry.userId === profileId);
  if (contributor) {
    return {
      userId: contributor.userId,
      name: contributor.name,
      role: contributor.role || 'user',
      editable: false,
      profile: getUserExperience(store, {
        id: contributor.userId,
        name: contributor.name,
        email: contributor.email,
        collegeId: contributor.collegeId,
        role: contributor.role,
      }, {
        reportsSubmitted: contributor.reportsSubmitted || 0,
        lostReports: contributor.lostReports || 0,
        foundReports: contributor.foundReports || 0,
        claimsSubmitted: contributor.claimsSubmitted || 0,
        claimsCompleted: contributor.claimsCompleted || 0,
        itemsReturned: contributor.itemsReturned || 0,
        campusCredits: contributor.campusCredits || 0,
      }),
    };
  }

  return {
    userId: profileId,
    name: 'Campus Member',
    role: 'user',
    editable: false,
    profile: getUserExperience(store, { id: profileId, name: 'Campus Member', role: 'user' }, currentStats),
  };
}

export function getInitials(name = '') {
  const parts = String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if ((parts?.length || 0) === 0) {
    return 'UL';
  }

  return parts.map((part) => part[0].toUpperCase()).join('');
}
