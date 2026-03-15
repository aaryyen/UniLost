/**
 * Returns a CSS color based on similarity score (0–100).
 * High score = green, medium = orange, low = red.
 */
export function similarityColor(score) {
  if (score >= 80) return 'var(--green)';
  if (score >= 55) return 'var(--orange)';
  return 'var(--red)';
}

/**
 * Returns a CSS gradient for progress bars based on score.
 */
export function similarityGradient(score) {
  if (score >= 80) return 'linear-gradient(90deg, #10B981, #34D399)';
  if (score >= 55) return 'linear-gradient(90deg, #F59E0B, #FCD34D)';
  return 'linear-gradient(90deg, #EF4444, #F87171)';
}

/**
 * Returns a label string for the score tier.
 */
export function similarityLabel(score) {
  if (score >= 80) return 'High Match';
  if (score >= 55) return 'Possible Match';
  return 'Low Match';
}

/**
 * Returns a badge class name for the score.
 */
export function similarityBadgeClass(score) {
  if (score >= 80) return 'badge-green';
  if (score >= 55) return 'badge-orange';
  return 'badge-red';
}
