import type { roleBreakdown } from './game-settings';

type RecommendedCounts = Partial<ReturnType<typeof roleBreakdown>>;

export const roleRecommendations: {
  defaults: RecommendedCounts;
  byPlayerCount: Partial<Record<number, RecommendedCounts>>;
} = {
  defaults: { minion: 2 },
  // Each row applies only to that exact player count. Use 0 to recommend none.
  byPlayerCount: {
    4: { minion: 0 },
    5: { minion: 0 },
    6: { minion: 1 },
    7: { minion: 1 },
    8: { minion: 2 },
  },
};

export function recommendedRoles(playerCount: number): RecommendedCounts {
  return { ...roleRecommendations.defaults, ...roleRecommendations.byPlayerCount[playerCount] };
}
