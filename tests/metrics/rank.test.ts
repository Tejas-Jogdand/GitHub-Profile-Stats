import { describe, it, expect } from 'vitest';
import { calculateRank } from '../../src/metrics/rank.js';

describe('Rank Calculation Engine', () => {
  it('should return grade C and 100th percentile for zero activity', () => {
    const result = calculateRank({
      stars: 0,
      prs: 0,
      commits: 0,
      issues: 0,
      reviews: 0,
      followers: 0,
    });

    expect(result.level).toBe('C');
    expect(result.percentile).toBe(100);
    expect(result.score).toBe(0);
  });

  it('should sanitize negative and non-finite inputs to zero safely', () => {
    const result = calculateRank({
      stars: -10,
      prs: Number.NaN,
      commits: Number.POSITIVE_INFINITY,
      issues: -1,
      reviews: Number.NEGATIVE_INFINITY,
      followers: -50,
    });

    expect(result.level).toBe('C');
    expect(result.percentile).toBe(100);
    expect(result.score).toBe(0);
  });

  it('should return grade S for top 1% activity', () => {
    const result = calculateRank({
      stars: 10000,
      prs: 1000,
      commits: 3000,
      issues: 300,
      reviews: 100,
      followers: 2000,
    });

    expect(result.level).toBe('S');
    expect(result.percentile).toBeLessThanOrEqual(1);
    expect(result.score).toBeGreaterThanOrEqual(99);
  });

  it('should return grade A+ for strong activity within top 12.5%', () => {
    const result = calculateRank({
      stars: 500,
      prs: 250,
      commits: 800,
      issues: 60,
      reviews: 20,
      followers: 120,
    });

    expect(result.level).toBe('A+');
    expect(result.percentile).toBeGreaterThan(1);
    expect(result.percentile).toBeLessThanOrEqual(12.5);
  });

  it('should assign intermediate grades across the percentile spectrum', () => {
    const gradeA = calculateRank({
      stars: 250,
      prs: 200,
      commits: 600,
      issues: 40,
      reviews: 10,
      followers: 50,
    });
    expect(gradeA.level).toBe('A');

    const gradeAMinus = calculateRank({
      stars: 150,
      prs: 120,
      commits: 350,
      issues: 30,
      reviews: 8,
      followers: 30,
    });
    expect(gradeAMinus.level).toBe('A-');

    const gradeBPlus = calculateRank({
      stars: 60,
      prs: 60,
      commits: 250,
      issues: 20,
      reviews: 4,
      followers: 15,
    });
    expect(['B+', 'B']).toContain(gradeBPlus.level);

    const lowMid = calculateRank({
      stars: 10,
      prs: 15,
      commits: 80,
      issues: 5,
      reviews: 1,
      followers: 3,
    });
    expect(['B-', 'C+']).toContain(lowMid.level);

    const minimal = calculateRank({
      stars: 1,
      prs: 1,
      commits: 10,
      issues: 1,
      reviews: 0,
      followers: 0,
    });
    expect(minimal.level).toBe('C');
  });

  it('should weight stars more heavily than followers or issues', () => {
    const starHeavy = calculateRank({
      stars: 200,
      prs: 0,
      commits: 0,
      issues: 0,
      reviews: 0,
      followers: 0,
    });

    const followerHeavy = calculateRank({
      stars: 0,
      prs: 0,
      commits: 0,
      issues: 0,
      reviews: 0,
      followers: 40,
    });

    // 200/50 = 4x median (weight 4) vs 40/10 = 4x median (weight 1)
    expect(starHeavy.percentile).toBeLessThan(followerHeavy.percentile);
    expect(starHeavy.score).toBeGreaterThan(followerHeavy.score);
  });

  it('should keep percentile and score bounded within [0, 100]', () => {
    const result = calculateRank({
      stars: 1_000_000,
      prs: 100_000,
      commits: 500_000,
      issues: 50_000,
      reviews: 50_000,
      followers: 500_000,
    });

    expect(result.percentile).toBeGreaterThanOrEqual(0);
    expect(result.percentile).toBeLessThanOrEqual(100);
    expect(result.score).toBeCloseTo(100 - result.percentile, 10);
  });
});
