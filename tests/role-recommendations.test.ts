import { expect, it } from 'vitest';
import { recommendedRoles, roleRecommendations } from '../shared/role-recommendations';

it('uses exact player counts, including zero recommendations, and explicit defaults otherwise', () => {
  const original = { ...roleRecommendations };
  try {
    roleRecommendations.defaults = { minion: 2 };
    roleRecommendations.byPlayerCount = { 6: { minion: 1, normie: 4 }, 7: { minion: 0 } };
    expect(recommendedRoles(6)).toEqual({ minion: 1, normie: 4 });
    expect(recommendedRoles(7)).toEqual({ minion: 0 });
    expect(recommendedRoles(8)).toEqual({ minion: 2 });
  } finally {
    Object.assign(roleRecommendations, original);
  }
});
