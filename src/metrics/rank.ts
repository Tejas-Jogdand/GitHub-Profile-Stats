import { RankInput, RankLevel, RankResult } from '../types/metrics.js';

interface MetricSpec {
  key: keyof RankInput;
  median: number;
  weight: number;
  cdf: (x: number) => number;
}

/**
 * Exponential cumulative distribution function: 1 - 2^(-x).
 */
function exponentialCdf(x: number): number {
  return 1 - 2 ** -x;
}

/**
 * Log-normal cumulative distribution approximation: x / (1 + x).
 */
function logNormalCdf(x: number): number {
  return x / (1 + x);
}

/**
 * Weighted metric model matching standard GitHub profile percentile scoring:
 * Stars (33.3%), PRs (25.0%), Commits (16.7%), Issues (8.3%), Reviews (8.3%), Followers (8.3%).
 */
const RANK_METRICS: readonly MetricSpec[] = [
  { key: 'stars', median: 50, weight: 4, cdf: logNormalCdf },
  { key: 'prs', median: 100, weight: 3, cdf: exponentialCdf },
  { key: 'commits', median: 250, weight: 2, cdf: exponentialCdf },
  { key: 'issues', median: 25, weight: 1, cdf: exponentialCdf },
  { key: 'reviews', median: 2, weight: 1, cdf: exponentialCdf },
  { key: 'followers', median: 10, weight: 1, cdf: logNormalCdf },
];

const TOTAL_WEIGHT = RANK_METRICS.reduce((sum, m) => sum + m.weight, 0);

const GRADE_THRESHOLDS: ReadonlyArray<{ maxPercentile: number; level: RankLevel }> = [
  { maxPercentile: 1, level: 'S' },
  { maxPercentile: 12.5, level: 'A+' },
  { maxPercentile: 25, level: 'A' },
  { maxPercentile: 37.5, level: 'A-' },
  { maxPercentile: 50, level: 'B+' },
  { maxPercentile: 62.5, level: 'B' },
  { maxPercentile: 75, level: 'B-' },
  { maxPercentile: 87.5, level: 'C+' },
  { maxPercentile: 100, level: 'C' },
];

function sanitizeMetric(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/**
 * Computes a deterministic developer rank/grade and percentile from GitHub metrics.
 * Lower percentile indicates a higher rank (top 1% = S, bottom = C).
 */
export function calculateRank(input: RankInput): RankResult {
  const weightedSum = RANK_METRICS.reduce((sum, metric) => {
    const normalized = sanitizeMetric(input[metric.key]) / metric.median;
    return sum + metric.weight * metric.cdf(normalized);
  }, 0);

  const rankFraction = 1 - weightedSum / TOTAL_WEIGHT;
  const percentile = Math.min(100, Math.max(0, rankFraction * 100));
  const score = 100 - percentile;

  const matched = GRADE_THRESHOLDS.find((threshold) => percentile <= threshold.maxPercentile);
  const level: RankLevel = matched ? matched.level : 'C';

  return {
    level,
    percentile,
    score,
  };
}
