import { RankResult } from '../../types/metrics.js';
import { CardTheme } from '../../types/render.js';
import { escapeXml } from './card.js';

export interface RankGaugeOptions {
  cx: number;
  cy: number;
  radius?: number;
  strokeWidth?: number;
  theme: CardTheme;
}

/**
 * Renders a circular SVG rank/grade gauge with colored progress arc and centered grade label.
 */
export function renderRankGauge(rank: RankResult, options: RankGaugeOptions): string {
  const {
    cx,
    cy,
    radius = 40,
    strokeWidth = 6,
    theme,
  } = options;

  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.min(100, Math.max(0, rank.score));
  const dashOffset = circumference * (1 - clampedScore / 100);
  const escapedLevel = escapeXml(rank.level);

  return `
    <!-- Developer Rank Gauge -->
    <style>
      @keyframes rankProgress {
        from { stroke-dashoffset: ${circumference.toFixed(2)}; }
        to { stroke-dashoffset: ${dashOffset.toFixed(2)}; }
      }
      .rank-circle {
        animation: rankProgress 1s ease-out forwards;
      }
      .rank-text {
        animation: fadeIn 0.8s ease-in-out;
      }
    </style>
    <g class="rank-gauge" transform="translate(${cx}, ${cy})" aria-label="Developer Rank ${escapedLevel}">
      <circle
        class="rank-circle-rim"
        cx="0"
        cy="0"
        r="${radius}"
        fill="none"
        stroke="${theme.progressBarBackground}"
        stroke-width="${strokeWidth}"
      />
      <circle
        class="rank-circle"
        cx="0"
        cy="0"
        r="${radius}"
        fill="none"
        stroke="${theme.titleColor}"
        stroke-width="${strokeWidth}"
        stroke-linecap="round"
        stroke-dasharray="${circumference.toFixed(2)}"
        stroke-dashoffset="${dashOffset.toFixed(2)}"
        transform="rotate(-90)"
      />
      <text
        class="stat-hero rank-text"
        x="0"
        y="8"
        text-anchor="middle"
        fill="${theme.statColor}"
      >${escapedLevel}</text>
    </g>`;
}
