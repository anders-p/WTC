import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  lobbies: defineTable({
    code: v.string(),
    test: v.boolean(),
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
