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
  if (!lobby || lobby.started) throw new Error('Organizer could not resume their lobby seat.');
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
  expect(bob).toMatchObject({ code: alice.code, started: false });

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

it('blocks Start for non-organizers, a mismatched roster in either direction, or an invalid role split', async () => {
  const t = convexTest(schema, modules);
  const { code, seatToken } = await createLobby(t, 'Alice');
  const start = (token = seatToken) => t.mutation(api.lobbies.start, { seatToken: token });
  await expect(start()).rejects.toThrow('exactly 6 players');
  const bob = randomUUID();
  await t.mutation(api.lobbies.join, { code, username: 'Bob', seatToken: bob });
  await expect(start(bob)).rejects.toThrow('Only the organizer');
  for (const username of ['Carol', 'Dave', 'Eve']) {
    await t.mutation(api.lobbies.join, { code, username, seatToken: randomUUID() });
  }
  const settings = { ...defaultGameSettings, expectedPlayerCount: 4, minionCount: 0 };
  await t.mutation(api.lobbies.updateSettings, { seatToken, settings });
  await expect(start()).rejects.toThrow('exactly 4 players');
  await t.mutation(api.lobbies.updateSettings, { seatToken, settings: { ...settings, expectedPlayerCount: 5, minionCount: 2 } });
  await expect(start()).rejects.toThrow('Fix the role split');
  expect(await t.query(api.lobbies.myRole, { seatToken })).toBeNull();
  expect(await t.query(api.lobbies.get, { seatToken })).toMatchObject({ started: false });
});

it.each([{ expectedPlayerCount: 4, minionCount: 0 }, { expectedPlayerCount: 9, minionCount: 3 }])(
  'assigns private roles for $expectedPlayerCount players and $minionCount Minions and locks the roster',
  async ({ expectedPlayerCount, minionCount }) => {
    const t = convexTest(schema, modules);
    const { code, seatToken } = await createLobby(t, 'Alice');
    const settings = { ...defaultGameSettings, expectedPlayerCount, minionCount };
    await t.mutation(api.lobbies.updateSettings, { seatToken, settings });
    const players = [{ seatToken, username: 'Alice' }];
    for (let i = 1; i < expectedPlayerCount; i++) {
      const player = { username: `Player ${i}`, seatToken: randomUUID() };
      await t.mutation(api.lobbies.join, { code, ...player });
      players.push(player);
    }
    const getRoles = () => Promise.all(players.map(({ seatToken }) => t.query(api.lobbies.myRole, { seatToken })));
    const sharedRoster = () => t.query(api.lobbies.roster, { seatToken, paginationOpts });
    const before = await sharedRoster();
    await t.mutation(api.lobbies.start, { seatToken });
    const roles = await getRoles();
    expect(roles.filter((assignment) => assignment?.role === 'psychopath')).toHaveLength(1);
    expect(roles.filter((assignment) => assignment?.role === 'minion')).toHaveLength(minionCount);
    expect(roles.filter((assignment) => assignment?.role === 'normie')).toHaveLength(expectedPlayerCount - minionCount - 1);
    for (const [i, assignment] of roles.entries()) {
      const role = assignment!.role;
      const teammates = players.filter((_, j) => i !== j && roles[j]?.role !== 'normie').map((player) => player.username);
      expect(assignment).toEqual({ role, teammates: role === 'normie' ? [] : teammates });
      const game = await t.query(api.lobbies.get, { seatToken: players[i].seatToken });
      expect(game).toMatchObject({ started: true, settings, playerCount: expectedPlayerCount });
      expect(game).not.toHaveProperty('role');
      expect(game).not.toHaveProperty('code');
    }
    expect(await t.query(api.lobbies.myRole, { seatToken: code })).toBeNull();
    expect(await t.query(api.lobbies.myRole, { seatToken: randomUUID() })).toBeNull();
    expect((await sharedRoster()).page).toEqual(before.page);
    await expect(t.mutation(api.lobbies.start, { seatToken })).rejects.toThrow('already started');
    await expect(t.mutation(api.lobbies.join, { code, username: 'Late player', seatToken: randomUUID() })).rejects.toThrow('already started');
    for (const player of players.slice(0, 2)) {
      await expect(t.mutation(api.lobbies.leave, { seatToken: player.seatToken })).rejects.toThrow('cannot leave');
    }
    expect(await getRoles()).toEqual(roles);

    const changed = { ...settings, cooldownSeconds: 0 };
    await expect(t.mutation(api.lobbies.updateSettings, { seatToken: players[1].seatToken, settings: changed })).rejects.toThrow('Only the organizer');
    for (const lockedChange of [{ expectedPlayerCount: 10 }, { minionCount: 1 }, { ballotVisibility: 'public' as const }]) {
      await expect(t.mutation(api.lobbies.updateSettings, { seatToken, settings: { ...changed, ...lockedChange } })).rejects.toThrow('locked after Start');
    }
    await t.mutation(api.lobbies.updateSettings, { seatToken, settings: changed });
    expect(await t.query(api.lobbies.get, { seatToken: players[1].seatToken })).toMatchObject({ settings: changed, settingsChangedAt: expect.any(Number) });
  },
);

async function fourPlayerGame(t: TestConvex<typeof schema>) {
  const organizer = await createLobby(t, 'Alice');
  await t.mutation(api.lobbies.updateSettings, {
    seatToken: organizer.seatToken, settings: { ...defaultGameSettings, expectedPlayerCount: 4, minionCount: 0 },
  });
  const bobToken = randomUUID();
  for (const username of ['Bob', 'Carol', 'Dave']) {
    await t.mutation(api.lobbies.join, {
      code: organizer.code, username, seatToken: username === 'Bob' ? bobToken : randomUUID(),
    });
  }
  const bob = (await t.query(api.lobbies.get, { seatToken: bobToken }))!;
  const start = () => t.mutation(api.lobbies.start, { seatToken: organizer.seatToken });
  return { organizer, bobToken, bobId: bob.viewerId, start };
}

it('saves, updates, and clears only the viewer’s notes and suspicions in their active game', async () => {
  const t = convexTest(schema, modules);
  const { organizer, bobToken, bobId, start } = await fourPlayerGame(t);
  const other = await createLobby(t, 'Elsewhere');
  const save = (seatToken: string, notes: string, suspectedRole?: 'psychopath' | 'normie' | 'minion', targetId = organizer.viewerId) =>
    t.mutation(api.lobbies.savePlayerNote, { seatToken, targetId, notes, suspectedRole });
  const roster = async (seatToken: string) => (await t.query(api.lobbies.gameRoster, { seatToken, paginationOpts })).page;

  expect(await roster(bobToken)).toEqual([]);
  await expect(save(bobToken, 'Not yet', 'minion')).rejects.toThrow('active game seat');
  await start();
  expect(await roster(organizer.code)).toEqual([]);
  expect(await roster(other.seatToken)).toEqual([]);
  await expect(save(organizer.code, 'Not a real seat')).rejects.toThrow('active game seat');
  await expect(save(bobToken, 'Outside this game', 'minion', other.viewerId)).rejects.toThrow('not in your game');
  await expect(save(bobToken, 'x'.repeat(2001))).rejects.toThrow('2000 characters');

  const before = await t.query(api.lobbies.myRole, { seatToken: organizer.seatToken });
  await save(bobToken, 'Suspicious\nsecond line', 'psychopath');
  await save(organizer.seatToken, 'Organizer’s own private note', 'normie', bobId);
  const aliceIn = async (seatToken: string) => (await roster(seatToken)).find(({ _id }) => _id === organizer.viewerId);
  expect(await aliceIn(bobToken)).toMatchObject({ username: 'Alice', notes: 'Suspicious\nsecond line', suspectedRole: 'psychopath' });
  expect(await aliceIn(bobToken)).not.toHaveProperty('role');
  const aliceOwnRow = await aliceIn(organizer.seatToken);
  const bobOwnRow = (await roster(bobToken)).find(({ _id }) => _id === bobId);
  for (const row of [aliceOwnRow, bobOwnRow]) {
    expect(row?.notes).toBe('');
    expect(row).not.toHaveProperty('suspectedRole');
  }
  expect(await t.query(api.lobbies.myRole, { seatToken: organizer.seatToken })).toEqual(before);

  await save(bobToken, 'Still keeping this note');
  expect((await aliceIn(bobToken))?.notes).toBe('Still keeping this note');
  expect(await aliceIn(bobToken)).not.toHaveProperty('suspectedRole');
  await save(bobToken, '  ');
  expect((await aliceIn(bobToken))?.notes).toBe('');
});

it('shows an unrevealed death only to the dead player, then shows the public death to everyone', async () => {
  const t = convexTest(schema, modules);
  const { organizer, bobToken, bobId, start } = await fourPlayerGame(t);
  await start();
  const roster = (seatToken: string) => t.query(api.lobbies.gameRoster, { seatToken, paginationOpts });
  const before = (await roster(organizer.seatToken)).page;
  expect(before.every(({ status }) => status === 'alive')).toBe(true);
  await t.run((ctx) => ctx.db.patch('lobbyPlayers', bobId, { death: 'hidden' }));
  expect((await roster(organizer.seatToken)).page).toEqual(before);
  expect((await roster(bobToken)).page.find(({ _id }) => _id === bobId)).toMatchObject({ status: 'dead', you: true });
  await t.run((ctx) => ctx.db.patch('lobbyPlayers', bobId, { death: 'public' }));
  expect((await roster(organizer.seatToken)).page.find(({ _id }) => _id === bobId)).toMatchObject({ status: 'dead', you: false });
});

it('switches role, roster visibility and notes only for the local Test Lobby organizer', async () => {
  vi.stubEnv('CONVEX_CLOUD_URL', 'http://localhost:3210');
  vi.useFakeTimers();
  const t = convexTest(schema, modules);
  const { code, seatToken, viewerId } = await createLobby(t, 'Alice', true, 2);
  const other = await createLobby(t, 'Elsewhere', true, 1);
  const bobToken = randomUUID();
  await t.mutation(api.lobbies.join, { code, username: 'Bob', seatToken: bobToken });
  await t.mutation(api.lobbies.updateSettings, { seatToken, settings: { ...defaultGameSettings, expectedPlayerCount: 4, minionCount: 0 } });
  await t.finishAllScheduledFunctions(vi.runAllTimers);

  const roster = (token: string) => t.query(api.lobbies.roster, { seatToken: token, paginationOpts });
  const [{ _id: botId }, { _id: secondBotId }] = (await roster(seatToken)).page.filter((player) => player.simulated);
  const foreignBot = (await roster(other.seatToken)).page.find((player) => player.simulated)!;
  const bob = (await roster(seatToken)).page.find((player) => player.username === 'Bob')!;
  const ownSeat = { seatToken };
  const botSeat = { seatToken, simulatedPlayerId: botId };
  type GameSeat = { seatToken: string; simulatedPlayerId?: typeof botId };
  const readRole = (seat: GameSeat) => t.query(api.lobbies.myRole, seat);
  const readRoster = async (seat: GameSeat) =>
    (await t.query(api.lobbies.gameRoster, { ...seat, paginationOpts })).page;
  const save = (seat: GameSeat, notes: string) =>
    t.mutation(api.lobbies.savePlayerNote, { ...seat, targetId: bob._id, notes });
  const expectDenied = async (seat: typeof botSeat) => {
    expect(await readRole(seat)).toBeNull();
    expect(await readRoster(seat)).toEqual([]);
    await expect(save(seat, 'Not permitted')).rejects.toThrow('active game seat');
  };

  await expectDenied(botSeat);
  await t.mutation(api.lobbies.start, ownSeat);
  await t.run(async (ctx) => {
    for (const id of [viewerId, bob._id, secondBotId]) await ctx.db.patch('lobbyPlayers', id, { role: 'normie' });
    await ctx.db.patch('lobbyPlayers', botId, { role: 'psychopath' });
    await ctx.db.patch('lobbyPlayers', secondBotId, { death: 'hidden' });
  });
  expect(await readRole(botSeat)).toEqual({ role: 'psychopath', teammates: [] });
  expect(await readRole(ownSeat)).toEqual({ role: 'normie', teammates: [] });
  await save(botSeat, 'Bot’s private note');
  await save(ownSeat, 'Alice’s private note');
  const secondBotSeat = { seatToken, simulatedPlayerId: secondBotId };
  for (const [seat, activeId, status, notes] of [
    [botSeat, botId, 'alive', 'Bot’s private note'],
    [secondBotSeat, secondBotId, 'dead', ''],
    [ownSeat, viewerId, 'alive', 'Alice’s private note'],
  ] as const) {
    const players = await readRoster(seat);
    expect(players.filter((player) => player.you).map((player) => player._id)).toEqual([activeId]);
    expect(players.find(({ _id }) => _id === secondBotId)?.status).toBe(status);
    expect(players.find(({ _id }) => _id === bob._id)?.notes).toBe(notes);
  }

  await expectDenied({ ...botSeat, seatToken: bobToken });
  await expectDenied({ ...botSeat, seatToken: randomUUID() });
  await expectDenied({ ...botSeat, simulatedPlayerId: bob._id });
  await expectDenied({ ...botSeat, simulatedPlayerId: foreignBot._id });
  vi.stubEnv('CONVEX_CLOUD_URL', 'https://example.convex.cloud');
  await expectDenied(botSeat);
  expect(await readRole(ownSeat)).toEqual({ role: 'normie', teammates: [] });
});

it('counts simulated seats at Start and ignores scheduled joins after Start', async () => {
  vi.stubEnv('CONVEX_CLOUD_URL', 'http://localhost:3210');
  vi.useFakeTimers();
  const t = convexTest(schema, modules);
  const { seatToken } = await createLobby(t, 'Alice', true);
  await t.mutation(api.lobbies.updateSettings, { seatToken, settings: { ...defaultGameSettings, expectedPlayerCount: 4, minionCount: 0 } });
  for (let i = 0; i < 3; i++) {
    await vi.advanceTimersByTimeAsync(1_500);
    await t.finishInProgressScheduledFunctions();
  }
  await t.mutation(api.lobbies.start, { seatToken });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  const seats = await t.run((ctx) => ctx.db.query('lobbyPlayers').collect());
  expect(seats).toHaveLength(4);
  expect(seats.filter((seat) => seat.simulated && seat.role)).toHaveLength(3);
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
