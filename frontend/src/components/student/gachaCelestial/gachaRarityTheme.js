const RARITY_THEME = {
  legendary: {
    rank: 5,
    stars: 5,
    label: 'Legendary Mascot',
    meteorCallout: 'LEGENDARY RADIANCE',
    veil: 'rgba(92, 56, 18, 0.28)',
    haloPrimary: '#F59E0B',
    haloSecondary: '#FEF08A',
    badgeBg: '#FEF3C7',
    badgeBorder: '#F59E0B',
    badgeText: '#92400E',
    starColor: '#F59E0B',
    stripBg: '#FFFBEB',
    stripAccent: '#FDE68A',
    stripBorder: '#F59E0B',
    stripLip: '#B45309',
    stripGlow: 'rgba(245, 158, 11, 0.52)',
    stripText: '#78350F',
    beamColor: '#FBBF24',
  },
  crystal: {
    rank: 6,
    stars: 5,
    label: 'Ultimate Treasure',
    meteorCallout: 'CELESTIAL RADIANCE',
    veil: 'rgba(92, 56, 18, 0.26)',
    haloPrimary: '#F59E0B',
    haloSecondary: '#FDE047',
    badgeBg: '#FEF3C7',
    badgeBorder: '#F59E0B',
    badgeText: '#92400E',
    starColor: '#F59E0B',
    stripBg: '#FFFBEB',
    stripAccent: '#FDE68A',
    stripBorder: '#F59E0B',
    stripLip: '#B45309',
    stripGlow: 'rgba(245, 158, 11, 0.58)',
    stripText: '#78350F',
    beamColor: '#F59E0B',
  },
  epic: {
    rank: 4,
    stars: 4,
    label: 'Epic Mascot',
    meteorCallout: 'ASTRAL ECLIPSE',
    veil: 'rgba(76, 46, 118, 0.34)',
    haloPrimary: '#A855F7',
    haloSecondary: '#E9D5FF',
    badgeBg: '#F3E8FF',
    badgeBorder: '#A855F7',
    badgeText: '#6B21A8',
    starColor: '#9333EA',
    stripBg: '#FAF5FF',
    stripAccent: '#EDE9FE',
    stripBorder: '#A855F7',
    stripLip: '#6B21A8',
    stripGlow: 'rgba(168, 85, 247, 0.44)',
    stripText: '#581C87',
    beamColor: '#A855F7',
  },
  rare: {
    rank: 3,
    stars: 4,
    label: 'Rare Mascot',
    meteorCallout: 'STARLIGHT RESONANCE',
    veil: 'rgba(36, 78, 86, 0.30)',
    haloPrimary: '#10B981',
    haloSecondary: '#A7F3D0',
    badgeBg: '#DCFCE7',
    badgeBorder: '#10B981',
    badgeText: '#065F46',
    starColor: '#10B981',
    stripBg: '#F0FDF4',
    stripAccent: '#DCFCE7',
    stripBorder: '#34D399',
    stripLip: '#047857',
    stripGlow: 'rgba(16, 185, 129, 0.38)',
    stripText: '#14532D',
    beamColor: '#10B981',
  },
  normal: {
    rank: 2,
    stars: 3,
    label: 'Normal Mascot',
    meteorCallout: 'STARFALL COMPANION',
    veil: 'rgba(66, 56, 102, 0.28)',
    haloPrimary: '#38BDF8',
    haloSecondary: '#BAE6FD',
    badgeBg: '#E0F2FE',
    badgeBorder: '#38BDF8',
    badgeText: '#075985',
    starColor: '#0284C7',
    stripBg: '#FFFDF9',
    stripAccent: '#E0F2FE',
    stripBorder: '#7DD3FC',
    stripLip: '#0284C7',
    stripGlow: 'rgba(56, 189, 248, 0.28)',
    stripText: '#1E293B',
    beamColor: '#38BDF8',
  },
  point: {
    rank: 1,
    stars: 3,
    label: 'Astral Bounty',
    meteorCallout: 'STARFALL WISH',
    veil: 'rgba(68, 54, 104, 0.25)',
    haloPrimary: '#F59E0B',
    haloSecondary: '#FDE68A',
    badgeBg: '#FFF8E8',
    badgeBorder: '#E4BA69',
    badgeText: '#784B12',
    starColor: '#D97706',
    stripBg: '#FFFDF7',
    stripAccent: '#F8EAD0',
    stripBorder: '#E2B86B',
    stripLip: '#B78332',
    stripGlow: 'rgba(180, 118, 28, 0.20)',
    stripText: '#4A2E14',
    beamColor: '#FBBF24',
  },
};

export function getItemRarityKey(item) {
  if (!item) return 'point';
  if (item.type === 'crystal' || item.rarity === 'crystal') return 'crystal';
  if (item.rarity === 'legendary') return 'legendary';
  if (item.rarity === 'epic') return 'epic';
  if (item.rarity === 'rare') return 'rare';
  if (item.type === 'mascot') return 'normal';
  return 'point';
}

export function getRarityTheme(itemOrKey) {
  const key = typeof itemOrKey === 'string' ? itemOrKey : getItemRarityKey(itemOrKey);
  return RARITY_THEME[key] || RARITY_THEME.point;
}

export const SUMMARY_AUTO_RETURN_SECONDS = 3;

export function resolvePostRollPhase(autoSkip) {
  return autoSkip ? 'summary' : 'meteor';
}

export function shouldRunSummaryAutoReturn({
  autoSkip = false,
  suppressed = false,
  blocked = false,
  cancelled = false,
} = {}) {
  return Boolean(autoSkip && !suppressed && !blocked && !cancelled);
}

export function sortPullsForGenshinSummary(pulls = []) {
  return pulls
    .map((pull, originalIndex) => ({
      pull,
      originalIndex,
      rank: getRarityTheme(pull?.item).rank,
      pts: pull?.item?.pointsRefund || 0,
    }))
    .sort((a, b) => {
      if (b.rank !== a.rank) return b.rank - a.rank;
      if (b.pts !== a.pts) return b.pts - a.pts;
      return a.originalIndex - b.originalIndex;
    });
}
