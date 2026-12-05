/// <reference types="vite/client" />
import { convexTest, type TestConvex } from 'convex-test';
import { afterEach, expect, it, vi } from 'vitest';
import { api, internal } from '../convex/_generated/api';
import schema from '../convex/schema';
import { defaultGameSettings, minimumPlayersForRoleBalance, roleBreakdown } from '../shared/game-settings';

const modules = import.meta.glob('../convex/**/*.{ts,js}');
const paginationOpts = { numItems: 20, cursor: null };
const randomUUID = () => crypto.randomUUID();

async function createLobby(t: TestConvex<typeof schema>, username: string, test = false, simulatedPlayerCount?: number) {
  const seatToken = randomUUID();
  await t.mutation(api.lobbies.create, { username, seatToken, test, simulatedPlayerCount });
  const lobby = await t.query(api.lobbies.get, { seatToken });
  if (!lobby) throw new Error('Organizer could not resume their seat.');
  return { ...lobby, seatToken };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

it('creates separate lobbies and shares only lobby-scoped roster data with members', async () => {
  const t = convexTest(schema, modules);
  const alice = await createLobby(t, ' Alice ');
  const other = await createLobby(t, 'Alice');
  expect(alice.code).toMatch(/^\d{6}$/);
  expect(other.code).not.toBe(alice.code);
  const seatToken = randomUUID();
  await t.mutation(api.lobbies.join, { code: ` ${alice.code} `, username: 'Bob', seatToken });
  const bob = await t.query(api.lobbies.get, { seatToken });
  expect(bob?.code).toBe(alice.code);

  const roster = await t.query(api.lobbies.roster, { seatToken, paginationOpts });
  expect(roster.page).toEqual([
    { _id: alice.viewerId, username: 'Alice', organizer: true, simulated: false },
    { _id: bob?.viewerId, username: 'Bob', organizer: false, simulated: false },
  ]);
  expect((await t.query(api.lobbies.roster, { seatToken: alice.seatToken, paginationOpts })).page).toEqual(roster.page);
  expect((await t.query(api.lobbies.roster, { seatToken: other.seatToken, paginationOpts })).page).toHaveLength(1);
  expect(await t.query(api.lobbies.get, { seatToken: alice.code })).toBeNull();
  expect((await t.query(api.lobbies.roster, { seatToken: randomUUID(), paginationOpts })).page).toEqual([]);
});

it('rejects invalid codes, invalid names, and duplicate names without letting a join reclaim a seat', async () => {
  const t = convexTest(schema, modules);
  const { code, seatToken } = await createLobby(t, 'Alice');
  const join = (username: string, joinCode = code, token = randomUUID()) =>
    t.mutation(api.lobbies.join, { code: joinCode, username, seatToken: token });

  await expect(join('Bob', '!')).rejects.toThrow('No lobby found');
  await expect(join(' ')).rejects.toThrow('Enter a username');
  await expect(join('Bob\nOther')).rejects.toThrow('Enter a username');
  await expect(join(' alice ')).rejects.toThrow('already in this lobby');
  await expect(join('Bob', code, seatToken)).rejects.toThrow('Could not use this seat token');
  expect((await t.query(api.lobbies.roster, { seatToken, paginationOpts })).page).toHaveLength(1);
});

it('schedules five separate roster joins by default in the local test lobby and never adds bots to a normal lobby', async () => {
  vi.stubEnv('CONVEX_CLOUD_URL', 'http://127.0.0.1:3210');
  vi.useFakeTimers();
  const t = convexTest(schema, modules);
  const testLobby = await createLobby(t, 'Bot 1', true);
  const normal = await createLobby(t, 'Alice');
  const roster = () => t.query(api.lobbies.roster, { seatToken: testLobby.seatToken, paginationOpts });
  const normalId = await t.run(async (ctx) => (await ctx.db.query('lobbies')
    .withIndex('by_code', (q) => q.eq('code', normal.code)).unique())!._id);
  await t.mutation(internal.lobbies.joinSimulatedPlayer, { lobbyId: normalId, number: 1 });

  expect((await roster()).page).toHaveLength(1);
  for (let count = 1; count <= 5; count++) {
    await vi.advanceTimersByTimeAsync(1_500);
    await t.finishInProgressScheduledFunctions();
    const players = (await roster()).page;
    expect(players).toHaveLength(count + 1);
    expect(players.filter((player) => player.simulated)).toHaveLength(count);
    expect((await t.query(api.lobbies.get, { seatToken: testLobby.seatToken }))?.playerCount).toBe(count + 1);
  }
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect((await roster()).page.map((p) => p.username)).toEqual(['Bot 1', 'Bot 1 (2)', 'Bot 2', 'Bot 3', 'Bot 4', 'Bot 5']);
  expect((await t.query(api.lobbies.roster, { seatToken: normal.seatToken, paginationOpts })).page).toHaveLength(1);
});

it('uses the selected simulated count only for local Test Lobbies, including zero', async () => {
  vi.stubEnv('CONVEX_CLOUD_URL', 'http://localhost:3210');
  vi.useFakeTimers();
  const t = convexTest(schema, modules);
  const withBots = await createLobby(t, 'Alice', true, 2);
  const withoutBots = await createLobby(t, 'Alice', true, 0);
  await expect(createLobby(t, 'Alice', false, 2)).rejects.toThrow('require a Test Lobby');
  await expect(createLobby(t, 'Alice', true, -1)).rejects.toThrow('whole simulated player count');
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect((await t.query(api.lobbies.get, { seatToken: withBots.seatToken }))?.playerCount).toBe(3);
  expect((await t.query(api.lobbies.get, { seatToken: withoutBots.seatToken }))?.playerCount).toBe(1);
});

it('lets only the organizer save lobby settings and allows an invalid role draft and extra joins', async () => {
  const t = convexTest(schema, modules);
  const alice = await createLobby(t, 'Alice');
  const other = await createLobby(t, 'Other');
  expect(alice.settings).toEqual(defaultGameSettings);
  expect(alice.organizer).toBe(true);
  const bobToken = randomUUID();
  await t.mutation(api.lobbies.join, { code: alice.code, username: 'Bob', seatToken: bobToken });
  const settings = { ...defaultGameSettings, expectedPlayerCount: 4, minionCount: 1, cooldownSeconds: 0 };
  await expect(t.mutation(api.lobbies.updateSettings, { seatToken: bobToken, settings })).rejects.toThrow('Only the organizer');
  await expect(t.mutation(api.lobbies.updateSettings, { seatToken: alice.code, settings })).rejects.toThrow('Only the organizer');
  await t.mutation(api.lobbies.updateSettings, { seatToken: alice.seatToken, settings });
  for (const username of ['Carol', 'Dave', 'Eve']) {
    await t.mutation(api.lobbies.join, { code: alice.code, username, seatToken: randomUUID() });
  }
  expect(await t.query(api.lobbies.get, { seatToken: bobToken })).toMatchObject({ organizer: false, settings, playerCount: 5 });
  expect((await t.query(api.lobbies.get, { seatToken: other.seatToken }))?.settings).toEqual(defaultGameSettings);
});

it('validates count bounds, availability and timer options on the server', async () => {
  const t = convexTest(schema, modules);
  const { seatToken } = await createLobby(t, 'Alice');
  const save = (overrides: Partial<typeof defaultGameSettings>) => t.mutation(api.lobbies.updateSettings, {
    seatToken, settings: { ...defaultGameSettings, ...overrides },
  });
  await expect(save({ expectedPlayerCount: 3 })).rejects.toThrow('at least 4 players');
  await expect(save({ minionCount: 0.5 })).rejects.toThrow('whole Minion count');
  await expect(save({ unavailableAllowance: 6 })).rejects.toThrow('At least one player');
  await expect(save({ ballotSeconds: 0 })).rejects.toThrow('listed timer duration');
  await expect(save({ initialNominationSeconds: 90 })).rejects.toThrow('listed timer duration');
  await save({ expectedPlayerCount: 4, minionCount: 0, unavailableAllowance: 3, ballotVisibility: 'public' });
  expect((await t.query(api.lobbies.get, { seatToken }))?.settings).toMatchObject({
    expectedPlayerCount: 4, minionCount: 0, unavailableAllowance: 3, ballotVisibility: 'public',
  });
});

it('derives the remaining Normie seats and requires a strict Normie majority', () => {
  const draft = { ...defaultGameSettings, expectedPlayerCount: 8, minionCount: 3 };
  expect(roleBreakdown(draft)).toEqual({ psychopath: 1, minion: 3, normie: 4 });
  expect(minimumPlayersForRoleBalance(draft)).toBe(9);
  expect(minimumPlayersForRoleBalance({ ...draft, minionCount: 0 })).toBeLessThanOrEqual(4);
});

it('lets a player leave without ending the lobby and rejoin only as a new seat', async () => {
  const t = convexTest(schema, modules);
  const organizer = await createLobby(t, 'Alice');
  const seatToken = randomUUID();
  await t.mutation(api.lobbies.join, { code: organizer.code, username: 'Bob', seatToken });
  const originalSeat = await t.query(api.lobbies.get, { seatToken });

  await t.mutation(api.lobbies.leave, { seatToken: organizer.code });
  expect((await t.query(api.lobbies.get, { seatToken: organizer.seatToken }))?.playerCount).toBe(2);
  await t.mutation(api.lobbies.leave, { seatToken });
  expect(await t.query(api.lobbies.get, { seatToken })).toBeNull();
  expect((await t.query(api.lobbies.get, { seatToken: organizer.seatToken }))?.playerCount).toBe(1);
  expect((await t.query(api.lobbies.roster, { seatToken: organizer.seatToken, paginationOpts })).page.map((p) => p.username)).toEqual(['Alice']);

  const newSeatToken = randomUUID();
  await t.mutation(api.lobbies.join, { code: organizer.code, username: 'Bob', seatToken: newSeatToken });
  expect((await t.query(api.lobbies.get, { seatToken: newSeatToken }))?.viewerId).not.toBe(originalSeat?.viewerId);
});

it('invalidates the lobby code and every seat immediately when the organizer leaves', async () => {
  vi.stubEnv('CONVEX_CLOUD_URL', 'http://localhost:3210');
  vi.useFakeTimers();
  const t = convexTest(schema, modules);
  const organizer = await createLobby(t, 'Alice', true);
  const otherLobby = await createLobby(t, 'Other');
  const seatToken = randomUUID();
  await t.mutation(api.lobbies.join, { code: organizer.code, username: 'Bob', seatToken });
  await t.mutation(api.lobbies.leave, { seatToken: organizer.seatToken });

  expect(await t.query(api.lobbies.get, { seatToken: organizer.seatToken })).toBeNull();
  expect(await t.query(api.lobbies.get, { seatToken })).toBeNull();
  expect((await t.query(api.lobbies.roster, { seatToken, paginationOpts })).page).toEqual([]);
  await expect(t.mutation(api.lobbies.join, { code: organizer.code, username: 'Bob', seatToken: randomUUID() })).rejects.toThrow('No lobby found');
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect(await t.run(async (ctx) => (await ctx.db.query('lobbyPlayers').take(2)).map((player) => player._id))).toEqual([otherLobby.viewerId]);
});

it('rejects test lobby creation on a cloud deployment', async () => {
  vi.stubEnv('CONVEX_CLOUD_URL', 'https://example.convex.cloud');
  const t = convexTest(schema, modules);
  expect(await t.query(api.lobbies.developerMode)).toBe(false);
  await expect(createLobby(t, 'Alice', true)).rejects.toThrow('requires local Convex');
});
