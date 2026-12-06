import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';
import { gameSettingsValidator, roleValidator } from './gameSettings';

export default defineSchema({
  lobbies: defineTable({
    code: v.string(),
    test: v.boolean(),
    settings: v.optional(gameSettingsValidator),
    playerCount: v.optional(v.number()),
    simulatedPlayerCount: v.optional(v.number()),
    started: v.optional(v.boolean()),
    settingsChangedAt: v.optional(v.number()),
  }).index('by_code', ['code']),
  lobbyPlayers: defineTable({
    lobbyId: v.id('lobbies'),
    username: v.string(),
    usernameKey: v.string(),
    organizer: v.boolean(),
    simulated: v.boolean(),
    seatToken: v.optional(v.string()),
    role: v.optional(roleValidator),
    death: v.optional(v.union(v.literal('hidden'), v.literal('public'))),
  })
    .index('by_lobby_and_username', ['lobbyId', 'usernameKey'])
    .index('by_lobby', ['lobbyId'])
    .index('by_seat_token', ['seatToken']),
  playerNotes: defineTable({
    viewerId: v.id('lobbyPlayers'),
    targetId: v.id('lobbyPlayers'),
    notes: v.string(),
    suspectedRole: v.optional(roleValidator),
  }).index('by_viewer_and_target', ['viewerId', 'targetId']),
});
