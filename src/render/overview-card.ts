import { OverviewStats, RankResult } from '../types/metrics.js';
import { CardTheme } from '../types/render.js';
import { CARD_DIMENSIONS } from '../config/constants.js';
import { renderCardWrapper, escapeXml } from './components/card.js';
import { renderIcon } from './components/icons.js';
import { renderRankGauge } from './components/rank-gauge.js';
import { calculateRank } from '../metrics/rank.js';

export interface OverviewCardOptions {
  username?: string;
  theme: CardTheme;
  hideRank?: boolean;
  rank?: RankResult;
}

/**
 * Renders the GitHub Overview statistics SVG card.
 */
export function renderOverviewCard(stats: OverviewStats, options: OverviewCardOptions): string {
  const { username, theme, hideRank = false } = options;
  const { width, height, borderRadius } = CARD_DIMENSIONS.OVERVIEW;

  const title = username
    ? `${escapeXml(username)}'s GitHub Stats`
    : 'GitHub Stats';

  const items = [
    {
      icon: 'star' as const,
      label: 'Total Stars Earned',
      value: stats.totalStars.toLocaleString(),
    },
    {
      icon: 'commit' as const,
      label: 'Total Commits',
      value: stats.totalCommits.toLocaleString(),
    },
    {
      icon: 'pr' as const,
      label: 'Total Pull Requests',
      value: stats.totalPRs.toLocaleString(),
    },
    {
      icon: 'issue' as const,
      label: 'Total Issues',
      value: stats.totalIssues.toLocaleString(),
    },
    {
      icon: 'repo' as const,
      label: 'Contributed to',
      value: stats.totalContributedTo.toLocaleString(),
    },
  ];

  const startY = 66;
  const rowHeight = 24;
  const valueX = hideRank ? width - 25 : 325;

  const rowsMarkup = items
    .map((item, index) => {
      const y = startY + index * rowHeight;
      const iconY = y - 13;
      const iconMarkup = renderIcon(item.icon, 25, iconY, theme.iconColor);

      return `
    <!-- ${item.label} -->
    ${iconMarkup}
    <text class="stat-label" x="50" y="${y}">${item.label}:</text>
    <text class="stat-value" x="${valueX}" y="${y}" text-anchor="end">${item.value}</text>`;
    })
    .join('');

  const rankResult = !hideRank
    ? options.rank ??
      calculateRank({
        stars: stats.totalStars,
        commits: stats.totalCommits,
        prs: stats.totalPRs,
        issues: stats.totalIssues,
        reviews: stats.totalReviews ?? 0,
        followers: stats.followers ?? 0,
      })
    : null;

  const gaugeMarkup = rankResult
    ? renderRankGauge(rankResult, {
        cx: 412,
        cy: 112,
        radius: 40,
        strokeWidth: 6,
        theme,
      })
    : '';

  return renderCardWrapper({
    width,
    height,
    borderRadius,
    title,
    titleIcon: 'repo',
    theme,
    bodyContent: `${rowsMarkup}${gaugeMarkup}`,
  });
}
