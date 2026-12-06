# Within the Collective — Core spec

Within the Collective is an in-person social deduction game for friends, played over hours, days, or weeks. The Expo app supports iOS and Android. It assigns roles, tracks the game, runs voting, and keeps players updated. Convex is the authoritative backend. Discussion and Kills happen in person; the app does not verify what happened in person.

See [GLOSSARY.md](../GLOSSARY.md) for game terms.

## 1. Lobby and roles

- The organizer creates a lobby and shares a six-digit join code. No account is required: players choose a username, which must be unique within the lobby ignoring case. The roster updates as players join. The app reopens the Lobby automatically if the saved seat still exists; the join code cannot reclaim a seat. Opening Rules or app Settings does not give up the seat.
- Back from the Lobby asks for confirmation. Confirming as a player gives up their seat and removes them from the roster. They can join again with the code as a new player. Confirming as the organizer ends the Lobby immediately, invalidates its code, and removes all seats. Players see a notice on the Game Menu; if they are reading Rules or app Settings, they stay on that page until they return to Game. Back from Game Settings to the Lobby does not affect the seat.
- The organizer sets the Expected Player Count separately from the joined roster. It defaults to six and cannot be lower than four. Players can still join above the expected count. Start requires an exact match: if 11 join a Lobby that expects 10, the organizer must update the expected count to 11 before starting.
- Each game has exactly one Psychopath, zero or more Minions, and enough Normies to outnumber the Psychopath and Minions combined. The organizer chooses the Minion count, which defaults to one. Normies fill the remaining seats. At four players, only zero Minions is valid; three Minions need at least nine players. Specialized Minions, Normies with powers, and Neutral roles are outside this version.
- The organizer can save a temporarily invalid role split while setting up. The Lobby explains the balance error and Start remains blocked until the split is valid and the joined count matches the expected count. The role breakdown shows role recommendations for the exact expected count. The [editable config](../shared/role-recommendations.ts) can set each role independently at each player count, with explicit defaults for unlisted values. Minions currently default to two, with zero recommended at 4 and 5 players and one at 6 and 7. Recommendations never override the organizer's choice or block Start on their own.
- Starting locks the roster, Expected Player Count, Minion count, and ballot visibility, and assigns roles privately. There are no joins or player removals after Start in the first version.
- In local Developer Mode only, the organizer chooses a simulated player count when creating a Test Lobby. It defaults to five, can be zero, and cannot be edited after creation. Simulated players join one at a time and count toward the expected roster just like other players; scheduled joins cannot add players after Start.
- After a local Test Lobby starts, the organiser can use the play icon at the left of a simulated player’s row to see and act as that player. The rest of the row still opens private Notes and Suspicion. The game shows whose seat is active. While switched, the play icon on the organiser’s own row returns them to their seat. Game Settings are read-only while playing as a simulated player. Switching does not change role assignments, does not allow taking over a human player’s seat, and does not carry over when reopening the app.
- The Psychopath and Minions see their own roles and who their teammates are. Normies see only their own role. The organizer can play; managing the game does not grant extra role knowledge.
- In an active game, the player list shows each player’s last known living/dead status to the viewer. A player can save private Notes and an optional Suspicion (Normie, Minion, or Psychopath) for each entry. These are saved with the viewer’s game seat, are never shared even with the organizer, and do not affect actual roles or game rules.

## 2. Kills, death, and Targets

- After making an in-person Kill, the Psychopath records it in the app. Convex accepts it only if the game is active, the reporter is the Psychopath, the target is another living player, and no Voting Session is open. The first version has no Kill cooldown.
- The Kill immediately changes the authoritative state. Only the killed player is notified of the death. Other players do not see the death until a Voting Session opens, or until the game ends if the Kill ends it. Opening a Voting Session reveals who is alive and dead, not who killed anyone, how, or when.
- A player removed by a Kill or Exile can still discuss and nominate, but cannot cast a ballot. Exile is public when finalized.
- A dead Minion stays on the Psychopath's team and never receives a Target.
- A dead Normie privately receives their first Target when the next Voting Session opens. The Target is drawn at random from all living players, regardless of role. To win personally, the dead Normie must make the Nomination that results in their Target's Exile. A qualifying ballot alone is not a win.
- If the Target is killed or exiled without the dead Normie achieving their objective, and the game continues, assign a new Target when the next Voting Session opens. Do not change the assignment early in a way that reveals a hidden death.

## 3. Calling and opening a Voting Session

- Any player can call for a Voting Session. It opens once enough players confirm availability. By default everyone must confirm, including Dead Players; a setting can permit a specified number to be unavailable, up to the player count minus one. At least one player must confirm. With 12 players and an allowance of two, 10 confirmations suffice.
- While confirmations are pending, no deaths are revealed and Kills can still happen. Once the session opens, reveal the living/dead roster and pause Kills until the session ends. That roster determines who can be nominated and who can vote. Being unavailable does not remove a living player from the Majority calculation.
- After a session ends, even if no one was exiled, apply the configured cooldown before another session can be called. A cooldown of zero allows the next call immediately. The first session has no cooldown.

## 4. Nominations, ballots, and Exile

1. When the session opens, players can discuss and nominate during the initial nomination window. Each player, living or dead, can make one Nomination per session. Each living player can be nominated at most once, whatever the result of their ballot.
2. A Nomination starts a timed window to discuss and vote on that nominee. Only living players can vote. The ballot runs for the full window; there is no running tally. At close, anonymous mode shows only totals. Public mode also shows who voted in favour of Exile.
3. A nominee qualifies for Exile with votes in favour from at least half of all living players, rounded up: four with eight alive, five with nine. There is no abstention category; a living player who does not vote in favour counts against Exile.
4. After each ballot, open the follow-up nomination window unless all living players have already been nominated, in which case the session ends immediately. If an initial or follow-up nomination window expires without another Nomination, the session ends.
5. On session close, exile only the unique nominee with the highest qualifying vote count. If nobody qualifies or two or more nominees tie for the highest qualifying count, nobody is exiled. For example, with eight living players, counts of four and five exile the nominee with five; counts of five and five exile neither.

### Game Settings

Game Settings apply only to the current game. Everyone in the game can view them from the Lobby or active Game screen; only the organizer can edit them. The role breakdown shows counts, never assignments. App Settings are separate.

| Setting | Default | Choices | Editable after Start |
| --- | --- | --- | --- |
| Expected Player Count | 6 | Whole numbers, at least 4 | No |
| Minion count | 1 | Whole numbers, zero or more; the role balance rule applies at Start | No |
| Players allowed to be unavailable | 0 | 0 through player count minus 1 | Between Voting Sessions |
| Initial nomination window | 5 minutes | 1, 2, 5, or 10 minutes | Between Voting Sessions |
| Ballot window | 2 minutes | 30 seconds, 1, 2, or 5 minutes | Between Voting Sessions |
| Follow-up nomination window | 1 minute | 15 or 30 seconds, 1 or 2 minutes | Between Voting Sessions |
| Ballot visibility | Anonymous | Anonymous or Public | No |
| Cooldown between Voting Sessions | 1 hour | None, 5 or 15 minutes, 1, 4, or 24 hours | Between Voting Sessions |
| Simulated player count (local Test Lobby only) | 5 | Whole numbers, zero or more | No; set at creation only |

“Between Voting Sessions” means no call is pending and no session is open. Changes apply to the next call or timer, not one already underway. In particular, editing the cooldown while waiting does not change the existing deadline; the new duration applies after the next session ends. Show a short, non-blocking in-game notice when a rule changes, including when it takes effect. No push notification or player acknowledgment is required.

## 5. Win conditions and final reveal

Evaluate win conditions after a recorded Kill or finalized Exile. The game ends immediately when any condition is met.

| Condition | Winners |
| --- | --- |
| The Psychopath is exiled. | All Normies, living or dead. |
| The Psychopath is alive and either no Normies remain alive or the Psychopath is one of the last two living players. | The Psychopath and all Minions, living or dead. The other survivor's role does not matter. |
| A dead Normie's own Nomination results in their Target's Exile. | That dead Normie. |

Award every win triggered by the same Exile; everyone not awarded a win loses. For example, if a dead Normie gets the Psychopath exiled as their Target, all Normies win and the result also credits the nominator's personal win. If that player's Target is a Minion and the Exile leaves only the Psychopath and one other player alive, the dead Normie and the Psychopath's team win together. A personal win with no simultaneous team win ends the game with everyone else losing.

Notify players that the game is over without spoiling the outcome. Players tap to reveal the winners, original roles, and final living/dead roster, including any unrevealed deaths. Anonymous ballots stay anonymous after the reveal.

## 6. Information boundaries

Convex keeps the full game state server-side and checks the caller's identity and permissions before accepting actions or returning private data. The app receives only shared game information appropriate for the current stage and private information that the caller is allowed to see. Hidden roles, unrevealed deaths, private Targets, and anonymous ballot identities must not appear in broadly readable data. In particular, keep the shared roster unchanged between a secret Kill and the next reveal. The organizer has no privileged view of hidden game state.

## Open follow-ups

- How players keep or recover access to their game seat when changing devices.
- When a pending Vote call expires, who can cancel it, and whether confirmations can be withdrawn.
- Ballot interaction details such as whether a player can change a submitted vote before the deadline.
- Which updates use push notifications rather than only in-app updates, including delivery when a player is offline. The game-over alert must remain spoiler-free.
