import { ConvexError, v } from 'convex/values';
import { minimumPlayers, timerPresets, type GameSettings } from '../shared/game-settings';

export const roleValidator = v.union(v.literal('psychopath'), v.literal('minion'), v.literal('normie'));

export const gameSettingsValidator = v.object({
  expectedPlayerCount: v.number(),
  minionCount: v.number(),
  unavailableAllowance: v.number(),
  initialNominationSeconds: v.number(),
  ballotSeconds: v.number(),
  followUpNominationSeconds: v.number(),
  cooldownSeconds: v.number(),
  ballotVisibility: v.union(v.literal('anonymous'), v.literal('public')),
});

export function validateLobbySettings(settings: GameSettings) {
  const { expectedPlayerCount, minionCount, unavailableAllowance } = settings;
  if (!Number.isSafeInteger(expectedPlayerCount) || expectedPlayerCount < minimumPlayers) {
    throw new ConvexError(`Expect at least ${minimumPlayers} players.`);
  }
  if (!Number.isSafeInteger(minionCount) || minionCount < 0) {
    throw new ConvexError('Enter a whole Minion count of zero or more.');
  }
  if (!Number.isSafeInteger(unavailableAllowance) || unavailableAllowance < 0 || unavailableAllowance >= expectedPlayerCount) {
    throw new ConvexError('At least one player must confirm availability.');
  }
  for (const timer of Object.keys(timerPresets) as (keyof typeof timerPresets)[]) {
    if (!timerPresets[timer].includes(settings[timer])) throw new ConvexError('Choose a listed timer duration.');
  }
}
