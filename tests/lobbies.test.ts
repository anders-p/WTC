/// <reference types="vite/client" />
import { convexTest, type TestConvex } from 'convex-test';
import { afterEach, expect, it, vi } from 'vitest';
import { api, internal } from '../convex/_generated/api';
import schema from '../convex/schema';

const modules = import.meta.glob('../convex/**/*.{ts,js}');
const paginationOpts = { numItems: 20, cursor: null };
const randomUUID = () => crypto.randomUUID();

async function createLobby(t: TestConvex<typeof schema>, username: string, test = false) {
  const seatToken = randomUUID();
  await t.mutation(api.lobbies.create, { username, seatToken, test });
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

it('schedules four separate roster joins in the local test lobby and never adds bots to a normal lobby', async () => {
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
  for (let count = 1; count <= 4; count++) {
    await vi.advanceTimersByTimeAsync(1_500);
    await t.finishInProgressScheduledFunctions();
    const players = (await roster()).page;
    expect(players).toHaveLength(count + 1);
    expect(players.filter((player) => player.simulated)).toHaveLength(count);
  }
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect((await roster()).page.map((p) => p.username)).toEqual(['Bot 1', 'Bot 1 (2)', 'Bot 2', 'Bot 3', 'Bot 4']);
  expect((await t.query(api.lobbies.roster, { seatToken: normal.seatToken, paginationOpts })).page).toHaveLength(1);
});

it('rejects test lobby creation on a cloud deployment', async () => {
  vi.stubEnv('CONVEX_CLOUD_URL', 'https://example.convex.cloud');
  const t = convexTest(schema, modules);
  expect(await t.query(api.lobbies.developerMode)).toBe(false);
  await expect(createLobby(t, 'Alice', true)).rejects.toThrow('requires local Convex');
});
