import { paginationOptsValidator } from 'convex/server';
import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { env, internalMutation, mutation, query, type MutationCtx, type QueryCtx } from './_generated/server';

const simulatedPlayerCount = 4;
const seatTokenPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const playerArgs = { username: v.string(), seatToken: v.string() };

function developerModeEnabled() {
  return /^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/?$/.test(env.CONVEX_CLOUD_URL ?? '');
}

function byCode(ctx: QueryCtx, code: string) {
  return ctx.db.query('lobbies').withIndex('by_code', (q) => q.eq('code', code)).unique();
}

async function newCode(ctx: MutationCtx) {
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = String(100_000 + Math.floor(Math.random() * 900_000));
    if (!(await byCode(ctx, code))) return code;
  }
  throw new ConvexError('Could not generate a join code. Try again.');
}

function bySeat(ctx: QueryCtx, seatToken: string) {
  if (!seatTokenPattern.test(seatToken)) return null;
  return ctx.db.query('lobbyPlayers').withIndex('by_seat_token', (q) => q.eq('seatToken', seatToken)).unique();
}

function byUsername(ctx: MutationCtx, lobbyId: Id<'lobbies'>, username: string) {
  return ctx.db.query('lobbyPlayers').withIndex('by_lobby_and_username', (q) =>
    q.eq('lobbyId', lobbyId).eq('usernameKey', username.toLowerCase()),
  ).unique();
}

async function addPlayer(
  ctx: MutationCtx,
  lobbyId: Id<'lobbies'>,
  rawUsername: string,
  player: { seatToken: string; organizer: boolean } | { simulated: true },
) {
  const username = rawUsername.trim().normalize('NFC');
  if (!username || username.length > 24 || /[\p{Cc}\p{Cf}\u2028\u2029]/u.test(username)) {
    throw new ConvexError('Enter a username of 1 to 24 characters, without line breaks or control characters.');
  }
  if (await byUsername(ctx, lobbyId, username)) {
    throw new ConvexError('That username is already in this lobby. Choose another.');
  }
  if ('seatToken' in player && (!seatTokenPattern.test(player.seatToken) || await bySeat(ctx, player.seatToken))) {
    throw new ConvexError('Could not use this seat token. Try again.');
  }
  await ctx.db.insert('lobbyPlayers', {
    lobbyId,
    username,
    usernameKey: username.toLowerCase(),
    organizer: 'organizer' in player && player.organizer,
    simulated: 'simulated' in player,
    ...('seatToken' in player ? { seatToken: player.seatToken } : {}),
  });
}

export const developerMode = query({ args: {}, handler: developerModeEnabled });

export const create = mutation({
  args: { ...playerArgs, test: v.boolean() },
  handler: async (ctx, { username, seatToken, test }) => {
    if (test && !developerModeEnabled()) throw new ConvexError('Developer Mode requires local Convex.');
    const lobbyId = await ctx.db.insert('lobbies', { code: await newCode(ctx), test });
    await addPlayer(ctx, lobbyId, username, { seatToken, organizer: true });
    if (test) await ctx.scheduler.runAfter(1_500, internal.lobbies.joinSimulatedPlayer, { lobbyId, number: 1 });
  },
});

export const join = mutation({
  args: { ...playerArgs, code: v.string() },
  handler: async (ctx, { code, username, seatToken }) => {
    const normalizedCode = code.trim().toUpperCase();
    const lobby = normalizedCode.length === 6 ? await byCode(ctx, normalizedCode) : null;
    if (!lobby) throw new ConvexError('No lobby found for that code. Check it and try again.');
    await addPlayer(ctx, lobby._id, username, { seatToken, organizer: false });
  },
});

export const get = query({
  args: { seatToken: v.string() },
  handler: async (ctx, { seatToken }) => {
    const seat = await bySeat(ctx, seatToken);
    if (!seat) return null;
    const lobby = await ctx.db.get('lobbies', seat.lobbyId);
    return lobby && { code: lobby.code, test: lobby.test, viewerId: seat._id };
  },
});

export const roster = query({
  args: { seatToken: v.string(), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { seatToken, paginationOpts }) => {
    const seat = await bySeat(ctx, seatToken);
    if (!seat) return { page: [], isDone: true, continueCursor: '' };
    const result = await ctx.db.query('lobbyPlayers')
      .withIndex('by_lobby', (q) => q.eq('lobbyId', seat.lobbyId))
      .paginate({ ...paginationOpts, numItems: Math.min(paginationOpts.numItems, 50) });
    return {
      ...result,
      page: result.page.map(({ _id, username, organizer, simulated }) => ({ _id, username, organizer, simulated })),
    };
  },
});

export const joinSimulatedPlayer = internalMutation({
  args: { lobbyId: v.id('lobbies'), number: v.number() },
  handler: async (ctx, { lobbyId, number }) => {
    if (!developerModeEnabled() || !(await ctx.db.get('lobbies', lobbyId))?.test) return;
    const base = `Bot ${number}`;
    let username = base;
    for (let suffix = 2; await byUsername(ctx, lobbyId, username); suffix++) username = `${base} (${suffix})`;
    await addPlayer(ctx, lobbyId, username, { simulated: true });
    if (number < simulatedPlayerCount) {
      await ctx.scheduler.runAfter(1_500, internal.lobbies.joinSimulatedPlayer, { lobbyId, number: number + 1 });
    }
  },
});
