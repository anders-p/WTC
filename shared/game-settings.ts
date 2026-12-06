export const minimumPlayers = 4;
export const defaultSimulatedPlayerCount = 5;

export const timerPresets = {
  initialNominationSeconds: [60, 120, 300, 600],
  ballotSeconds: [30, 60, 120, 300],
  followUpNominationSeconds: [15, 30, 60, 120],
  cooldownSeconds: [0, 300, 900, 3600, 14400, 86400],
} satisfies Record<string, number[]>;

export type GameSettings = {
  expectedPlayerCount: number;
  minionCount: number;
  unavailableAllowance: number;
  ballotVisibility: 'anonymous' | 'public';
} & Record<keyof typeof timerPresets, number>;

export const defaultGameSettings: GameSettings = {
  expectedPlayerCount: 6,
  minionCount: 1,
  unavailableAllowance: 0,
  initialNominationSeconds: 300,
  ballotSeconds: 120,
  followUpNominationSeconds: 60,
  cooldownSeconds: 3600,
  ballotVisibility: 'anonymous',
};

export const lockedGameSettings = ['expectedPlayerCount', 'minionCount', 'ballotVisibility'] as const;

export function roleBreakdown({ expectedPlayerCount, minionCount }: GameSettings) {
  const psychopath = 1;
  const normie = expectedPlayerCount - psychopath - minionCount;
  return { psychopath, minion: minionCount, normie };
}

export function minimumPlayersForRoleBalance(settings: GameSettings) {
  const { psychopath, minion } = roleBreakdown(settings);
  return 2 * (psychopath + minion) + 1;
}

export function startGameBlocker(settings: GameSettings, joinedCount: number) {
  if (settings.expectedPlayerCount < minimumPlayersForRoleBalance(settings)) {
    return 'Fix the role split in Game Settings before starting.';
  }
  if (joinedCount !== settings.expectedPlayerCount) {
    return `Start requires exactly ${settings.expectedPlayerCount} players. ${joinedCount} joined.`;
  }
}
