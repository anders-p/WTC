import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';
import { gameSettingsValidator } from './gameSettings';

export default defineSchema({
  lobbies: defineTable({
    code: v.string(),
    test: v.boolean(),
    settings: v.optional(gameSettingsValidator),
    playerCount: v.optional(v.number()),
    simulatedPlayerCount: v.optional(v.number()),
  }).index('by_code', ['code']),
  lobbyPlayers: defineTable({
    lobbyId: v.id('lobbies'),
    username: v.string(),
    usernameKey: v.string(),
    organizer: v.boolean(),
    simulated: v.boolean(),
    seatToken: v.optional(v.string()),
  })
    .index('by_lobby_and_username', ['lobbyId', 'usernameKey'])
    .index('by_lobby', ['lobbyId'])
    .index('by_seat_token', ['seatToken']),
});
