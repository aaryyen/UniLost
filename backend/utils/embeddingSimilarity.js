function toPlainItem(item) {
  if (item?.toObject) {
    return item.toObject();
  }

  return item;
}

export function normalizeEmbedding(value) {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }

  const normalized = new Array(value.length);

  for (let i = 0; i < value.length; i += 1) {
    const numericValue = Number(value[i]);

    if (!Number.isFinite(numericValue)) {
      return null;
    }

    normalized[i] = numericValue;
  }

  return normalized;
}

export function cosineSimilarity(leftEmbedding, rightEmbedding) {
  const left = normalizeEmbedding(leftEmbedding);
  const right = normalizeEmbedding(rightEmbedding);

  if (!left || !right || left.length !== right.length) {
    return null;
  }

  let dotProduct = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;

  for (let i = 0; i < left.length; i += 1) {
    const leftValue = left[i];
    const rightValue = right[i];

    dotProduct += leftValue * rightValue;
    leftMagnitude += leftValue * leftValue;
    rightMagnitude += rightValue * rightValue;
  }

  if (leftMagnitude === 0 || rightMagnitude === 0) {
    return null;
  }

  return dotProduct / (Math.sqrt(leftMagnitude) * Math.sqrt(rightMagnitude));
}

export function findTopSimilarItems(sourceEmbedding, items = [], options = {}) {
  const {
    threshold = 0.75,
    limit = 5,
    excludeId = null,
  } = options;

  const normalizedSource = normalizeEmbedding(sourceEmbedding);

  if (!normalizedSource || !Array.isArray(items) || items.length === 0) {
    return [];
  }

  const matches = [];
  const excludedId = excludeId ? String(excludeId) : null;

  for (let i = 0; i < items.length; i += 1) {
    const candidate = items[i];
    const candidateId = String(candidate?._id || candidate?.id || '');

    if (excludedId && candidateId === excludedId) {
      continue;
    }

    const similarityScore = cosineSimilarity(normalizedSource, candidate?.ai_embedding);

    if (typeof similarityScore !== 'number' || similarityScore <= threshold) {
      continue;
    }

    const plainCandidate = toPlainItem(candidate);
    const { ai_embedding, embedding, ...candidateWithoutEmbeddings } = plainCandidate || {};

    matches.push({
      ...candidateWithoutEmbeddings,
      similarityScore: Number(similarityScore.toFixed(4)),
    });
  }

  matches.sort((left, right) => right.similarityScore - left.similarityScore);
  return matches.slice(0, limit);
}
