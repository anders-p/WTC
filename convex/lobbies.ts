import { paginationOptsValidator } from 'convex/server';
import { ConvexError, v } from 'convex/values';
import { defaultGameSettings, defaultSimulatedPlayerCount, lockedGameSettings, startGameBlocker } from '../shared/game-settings';
import { maxNoteLength } from '../shared/player-notes';
import { internal } from './_generated/api';
import type { Doc, Id } from './_generated/dataModel';
import { env, internalMutation, mutation, query, type MutationCtx, type QueryCtx } from './_generated/server';

import { gameSettingsValidator, roleValidator, validateLobbySettings } from './gameSettings';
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

const gameSeatArgs = { seatToken: v.string(), simulatedPlayerId: v.optional(v.id('lobbyPlayers')) };

async function activeGameSeat(ctx: QueryCtx, { seatToken, simulatedPlayerId }: {
  seatToken: string;
  simulatedPlayerId?: Id<'lobbyPlayers'>;
}) {
  const seat = await bySeat(ctx, seatToken);
  if (!seat) return null;
  const lobby = await ctx.db.get('lobbies', seat.lobbyId);
  if (!lobby?.started) return null;
  if (!simulatedPlayerId) return seat;
  if (!developerModeEnabled() || !lobby.test || !seat.organizer) return null;
  const simulated = await ctx.db.get('lobbyPlayers', simulatedPlayerId);
  return simulated?.simulated && simulated.lobbyId === seat.lobbyId ? simulated : null;
}

function byUsername(ctx: MutationCtx, lobbyId: Id<'lobbies'>, username: string) {
  return ctx.db.query('lobbyPlayers').withIndex('by_lobby_and_username', (q) =>
    q.eq('lobbyId', lobbyId).eq('usernameKey', username.toLowerCase()),
  ).unique();
}

async function countPlayers(ctx: QueryCtx, lobby: Doc<'lobbies'>) {
  if (lobby.playerCount !== undefined) return lobby.playerCount;
  // Older lobbies didn't store a count; the next join or settings save records it.
  let count = 0;
  for await (const _ of ctx.db.query('lobbyPlayers').withIndex('by_lobby', (q) => q.eq('lobbyId', lobby._id))) count++;
  return count;
}

async function addPlayer(
  ctx: MutationCtx,
  lobbyId: Id<'lobbies'>,
  rawUsername: string,
  player: { seatToken: string; organizer: boolean } | { simulated: true },
) {
  const lobby = await ctx.db.get('lobbies', lobbyId);
  if (!lobby) throw new ConvexError('This lobby is no longer available.');
  if (lobby.started) throw new ConvexError('This game has already started.');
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
  const playerCount = await countPlayers(ctx, lobby);
  await ctx.db.insert('lobbyPlayers', {
    lobbyId,
    username,
    usernameKey: username.toLowerCase(),
    organizer: 'organizer' in player && player.organizer,
    simulated: 'simulated' in player,
    ...('seatToken' in player ? { seatToken: player.seatToken } : {}),
  });
  await ctx.db.patch('lobbies', lobbyId, { playerCount: playerCount + 1 });
}

export const developerMode = query({ args: {}, handler: developerModeEnabled });

export const create = mutation({
  args: { ...playerArgs, test: v.boolean(), simulatedPlayerCount: v.optional(v.number()) },
  handler: async (ctx, { username, seatToken, test, simulatedPlayerCount }) => {
    if (test && !developerModeEnabled()) throw new ConvexError('Developer Mode requires local Convex.');
    if (!test && simulatedPlayerCount !== undefined) throw new ConvexError('Simulated players require a Test Lobby.');
    const botCount = simulatedPlayerCount ?? defaultSimulatedPlayerCount;
    if (!Number.isSafeInteger(botCount) || botCount < 0) throw new ConvexError('Choose a whole simulated player count of zero or more.');
    const lobbyId = await ctx.db.insert('lobbies', {
      code: await newCode(ctx), test, settings: defaultGameSettings, playerCount: 0,
      ...(test ? { simulatedPlayerCount: botCount } : {}),
    });
    await addPlayer(ctx, lobbyId, username, { seatToken, organizer: true });
    if (test && botCount > 0) await ctx.scheduler.runAfter(1_500, internal.lobbies.joinSimulatedPlayer, { lobbyId, number: 1 });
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

export const leave = mutation({
  args: { seatToken: v.string() },
  handler: async (ctx, { seatToken }) => {
    const seat = await bySeat(ctx, seatToken);
    if (!seat) return;
    const lobby = await ctx.db.get('lobbies', seat.lobbyId);
    if (!lobby) return;
    if (lobby.started) throw new ConvexError('Players cannot leave after the game starts.');
    if (seat.organizer) {
      // Removing the lobby immediately revokes access and stops scheduled simulated joins.
      await ctx.db.delete('lobbies', lobby._id);
      await ctx.scheduler.runAfter(0, internal.lobbies.removeEndedLobbySeats, { lobbyId: lobby._id });
    } else {
      const playerCount = await countPlayers(ctx, lobby);
      await ctx.db.delete('lobbyPlayers', seat._id);
      await ctx.db.patch('lobbies', lobby._id, { playerCount: playerCount - 1 });
    }
  },
});

export const removeEndedLobbySeats = internalMutation({
  args: { lobbyId: v.id('lobbies') },
  handler: async (ctx, { lobbyId }) => {
    if (await ctx.db.get('lobbies', lobbyId)) return;
    const batchSize = 100;
    const seats = await ctx.db.query('lobbyPlayers').withIndex('by_lobby', (q) => q.eq('lobbyId', lobbyId)).take(batchSize);
    await Promise.all(seats.map(({ _id }) => ctx.db.delete('lobbyPlayers', _id)));
    if (seats.length === batchSize) await ctx.scheduler.runAfter(0, internal.lobbies.removeEndedLobbySeats, { lobbyId });
  },
});

export const get = query({
  args: { seatToken: v.string() },
  handler: async (ctx, { seatToken }) => {
    const seat = await bySeat(ctx, seatToken);
    if (!seat) return null;
    const lobby = await ctx.db.get('lobbies', seat.lobbyId);
    if (!lobby) return null;
    const shared = {
      test: lobby.test, viewerId: seat._id, organizer: seat.organizer,
      playerCount: await countPlayers(ctx, lobby), settings: lobby.settings ?? defaultGameSettings,
    };
    return lobby.started
      ? { ...shared, started: true as const, settingsChangedAt: lobby.settingsChangedAt }
      : { ...shared, started: false as const, code: lobby.code };
  },
});

export const updateSettings = mutation({
  args: { seatToken: v.string(), settings: gameSettingsValidator },
  handler: async (ctx, { seatToken, settings }) => {
    const seat = await bySeat(ctx, seatToken);
    if (!seat?.organizer) throw new ConvexError('Only the organizer can edit Game Settings.');
    const lobby = await ctx.db.get('lobbies', seat.lobbyId);
    if (!lobby) throw new ConvexError('This lobby is no longer available.');
    validateLobbySettings(settings);
    const previous = lobby.settings ?? defaultGameSettings;
    if (lobby.started && lockedGameSettings.some((key) => settings[key] !== previous[key])) {
      throw new ConvexError('Expected Player Count, Minion count, and ballot visibility are locked after Start.');
    }
    if (lobby.started && !Object.keys(settings).some((key) => settings[key as keyof typeof settings] !== previous[key as keyof typeof settings])) return;
    await ctx.db.patch('lobbies', lobby._id, {
      settings, playerCount: await countPlayers(ctx, lobby),
      ...(lobby.started ? { settingsChangedAt: Date.now() } : {}),
    });
  },
});

export const start = mutation({
  args: { seatToken: v.string() },
  handler: async (ctx, { seatToken }) => {
    const seat = await bySeat(ctx, seatToken);
    if (!seat?.organizer) throw new ConvexError('Only the organizer can start the game.');
    const lobby = await ctx.db.get('lobbies', seat.lobbyId);
    if (!lobby) throw new ConvexError('This lobby is no longer available.');
    if (lobby.started) throw new ConvexError('This game has already started.');
    const settings = lobby.settings ?? defaultGameSettings;
    const blocker = startGameBlocker(settings, await countPlayers(ctx, lobby));
    if (blocker) throw new ConvexError(blocker);

    const players = await ctx.db.query('lobbyPlayers').withIndex('by_lobby', (q) => q.eq('lobbyId', lobby._id)).collect();
    // Shuffle all seats uniformly before assigning each configured role.
    for (let i = players.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [players[i], players[j]] = [players[j], players[i]];
    }
    await Promise.all(players.map((player, i) => ctx.db.patch('lobbyPlayers', player._id, {
      role: i === 0 ? 'psychopath' : i <= settings.minionCount ? 'minion' : 'normie',
    })));
    await ctx.db.patch('lobbies', lobby._id, { started: true });
  },
});

export const myRole = query({
  args: gameSeatArgs,
  handler: async (ctx, args) => {
    const seat = await activeGameSeat(ctx, args);
    if (!seat?.role) return null;
    if (seat.role === 'normie') return { role: seat.role, teammates: [] };
    const players = await ctx.db.query('lobbyPlayers').withIndex('by_lobby', (q) => q.eq('lobbyId', seat.lobbyId)).collect();
    return {
      role: seat.role,
      teammates: players.filter((player) => player._id !== seat._id && (player.role === 'psychopath' || player.role === 'minion'))
        .map((player) => player.username),
    };
  },
});

export const roster = query({
  args: { seatToken: v.string(), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { seatToken, paginationOpts }) => {
    const seat = await bySeat(ctx, seatToken);
    if (!seat || !(await ctx.db.get('lobbies', seat.lobbyId))) return { page: [], isDone: true, continueCursor: '' };
    const result = await ctx.db.query('lobbyPlayers')
      .withIndex('by_lobby', (q) => q.eq('lobbyId', seat.lobbyId))
      .paginate({ ...paginationOpts, numItems: Math.min(paginationOpts.numItems, 50) });
    return {
      ...result,
      page: result.page.map(({ _id, username, organizer, simulated }) => ({ _id, username, organizer, simulated })),
    };
  },
});

function noteFor(ctx: QueryCtx, viewerId: Id<'lobbyPlayers'>, targetId: Id<'lobbyPlayers'>) {
  return ctx.db.query('playerNotes').withIndex('by_viewer_and_target', (q) =>
    q.eq('viewerId', viewerId).eq('targetId', targetId),
  ).unique();
}

export const gameRoster = query({
  args: { ...gameSeatArgs, paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts, ...gameSeat }) => {
    const viewer = await activeGameSeat(ctx, gameSeat);
    if (!viewer) {
      return { page: [], isDone: true, continueCursor: '' };
    }
    const result = await ctx.db.query('lobbyPlayers').withIndex('by_lobby', (q) => q.eq('lobbyId', viewer.lobbyId))
      .paginate({ ...paginationOpts, numItems: Math.min(paginationOpts.numItems, 50) });
    const page = await Promise.all(result.page.map(async ({ _id, username, simulated, death }) => {
      const note = await noteFor(ctx, viewer._id, _id);
      return {
        _id, username, simulated, you: _id === viewer._id,
        // An unrevealed death is visible only to the dead player.
        status: death === 'public' || (death === 'hidden' && _id === viewer._id) ? 'dead' as const : 'alive' as const,
        notes: note?.notes ?? '', suspectedRole: note?.suspectedRole,
      };
    }));
    return { ...result, page };
  },
});

export const savePlayerNote = mutation({
  args: { ...gameSeatArgs, targetId: v.id('lobbyPlayers'), notes: v.string(), suspectedRole: v.optional(roleValidator) },
  handler: async (ctx, { targetId, notes, suspectedRole, ...gameSeat }) => {
    const viewer = await activeGameSeat(ctx, gameSeat);
    if (!viewer) {
      throw new ConvexError('An active game seat is required to save Notes.');
    }
    const target = await ctx.db.get('lobbyPlayers', targetId);
    if (!target || target.lobbyId !== viewer.lobbyId) throw new ConvexError('This player is not in your game.');
    if (notes.length > maxNoteLength) throw new ConvexError(`Notes must be ${maxNoteLength} characters or fewer.`);

    const previous = await noteFor(ctx, viewer._id, targetId);
    if (!notes.trim() && !suspectedRole) {
      if (previous) await ctx.db.delete('playerNotes', previous._id);
    } else if (previous) {
      await ctx.db.patch('playerNotes', previous._id, { notes, suspectedRole });
    } else {
      await ctx.db.insert('playerNotes', { viewerId: viewer._id, targetId, notes, suspectedRole });
    }
  },
});

export const joinSimulatedPlayer = internalMutation({
  args: { lobbyId: v.id('lobbies'), number: v.number() },
  handler: async (ctx, { lobbyId, number }) => {
    const lobby = await ctx.db.get('lobbies', lobbyId);
    if (!developerModeEnabled() || !lobby?.test || lobby.started) return;
    const botCount = lobby.simulatedPlayerCount ?? 4; // Previously scheduled Test Lobbies used four.
    if (number > botCount) return;
    const base = `Bot ${number}`;
    let username = base;
    for (let suffix = 2; await byUsername(ctx, lobbyId, username); suffix++) username = `${base} (${suffix})`;
    await addPlayer(ctx, lobbyId, username, { simulated: true });
    if (number < botCount) {
      await ctx.scheduler.runAfter(1_500, internal.lobbies.joinSimulatedPlayer, { lobbyId, number: number + 1 });
    }
  },
});
