const CLAIM_THRESHOLD = 52;

function normalizeText(value = '') {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeEmbedding(value) {
  if (!Array.isArray(value) || value.length === 0) {
    return [];
  }

  const normalized = value.map((v) => (typeof v === 'number' ? v : Number(v)));
  if (!normalized.every((v) => Number.isFinite(v))) {
    return [];
  }
  return normalized;
}

function cosineSimilarity(vecA, vecB) {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length === 0 || vecB.length === 0) {
    return null;
  }

  if (vecA.length !== vecB.length) {
    return null;
  }

  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (let i = 0; i < vecA.length; i += 1) {
    const a = vecA[i];
    const b = vecB[i];

    if (!Number.isFinite(a) || !Number.isFinite(b)) {
      return null;
    }

    dot += a * b;
    magA += a * a;
    magB += b * b;
  }

  if (magA === 0 || magB === 0) {
    return null;
  }

  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

function tokenSet(value) {
  return new Set(
    normalizeText(value)
      .split(' ')
      .filter((token) => token.length > 2),
  );
}

function overlapScore(left, right) {
  const leftTokens = tokenSet(left);
  const rightTokens = tokenSet(right);

  if (!leftTokens.size || !rightTokens.size) {
    return 0;
  }

  const shared = [...leftTokens].filter((token) => rightTokens.has(token)).length;
  return shared / Math.max(leftTokens.size, rightTokens.size);
}

export function resolveItemDate(item) {
  return item?.date || item?.createdAt || item?.updatedAt || null;
}

function daysBetween(left, right) {
  if (!left || !right) {
    return 0;
  }

  const diff = Math.abs(new Date(left).getTime() - new Date(right).getTime());
  return diff / (1000 * 60 * 60 * 24);
}

export function getMatchScore(report, candidate) {
  const reportEmbedding = normalizeEmbedding(report?.ai_embedding);
  const candidateEmbedding = normalizeEmbedding(candidate?.ai_embedding);
  const embeddingCosine = cosineSimilarity(reportEmbedding, candidateEmbedding);

  if (typeof embeddingCosine === 'number') {
    // Cosine similarity is typically [-1, 1]. For matching we clamp negatives to 0
    // and expose a 0-100 score expected by the frontend.
    return Math.round(Math.max(0, embeddingCosine) * 100);
  }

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

export function buildReportMatches(report, foundItems = [], userId) {
  const reportId = String(report?._id || report?.id || '');

  return foundItems
    .filter((item) => {
      const itemId = String(item?._id || item?.id || '');
      const ownerId = String(item?.userId?._id || item?.userId?.id || item?.userId || '');
      return item?.status !== 'resolved'
        && itemId !== reportId
        && ownerId !== String(userId);
    })
    .map((item) => {
      const similarityScore = getMatchScore(report, item);

      return {
        ...item.toObject?.() || item,
        id: String(item?._id || item?.id || ''),
        lostReportId: String(report?._id || report?.id || ''),
        foundReportId: String(item?._id || item?.id || ''),
        finderId: String(item?.userId?._id || item?.userId?.id || item?.userId || ''),
        type: 'found',
        similarityScore,
        similarityLabel: getMatchLabel(similarityScore),
      };
    })
    .filter((match) => match.similarityScore >= CLAIM_THRESHOLD)
    .sort((left, right) => right.similarityScore - left.similarityScore)
    .slice(0, 6);
}

export function summarizeClaimOverview(lostReports = [], foundItems = [], userId) {
  const reports = lostReports.map((report) => ({
    ...report.toObject?.() || report,
    id: String(report?._id || report?.id || ''),
    type: 'lost',
    matches: buildReportMatches(report, foundItems, userId),
  }));

  const matchedReports = reports.filter((report) => report.matches.length > 0);

  return {
    lostReports: reports,
    matchedReports,
    unlocked: matchedReports.length > 0,
    hasLostReport: reports.length > 0,
  };
}

export function canClaimItemForReport(report, item, userId) {
  if (!report || !item || item.type !== 'found' || item.status === 'claimed') {
    return false;
  }

  const reportOwnerId = String(report?.reportedBy?._id || report?.reportedBy?.id || report?.reportedBy || '');
  const itemOwnerId = String(item?.reportedBy?._id || item?.reportedBy?.id || item?.reportedBy || '');

  if (reportOwnerId !== String(userId) || itemOwnerId === String(userId)) {
    return false;
  }

  return getMatchScore(report, item) >= CLAIM_THRESHOLD;
}

export { CLAIM_THRESHOLD };
