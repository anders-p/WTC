# Within the Collective — Core spec

Within the Collective is an in-person social deduction game for friends, played over hours, days, or weeks. The Expo app supports iOS and Android. It assigns roles, tracks the game, runs voting, and keeps players updated. Convex is the authoritative backend. Discussion and Kills happen in person; the app does not verify what happened in person.

See [GLOSSARY.md](../GLOSSARY.md) for game terms.

## 1. Lobby and roles

- The organizer creates a lobby and shares a six-digit join code. No account is required: players choose a username, which must be unique within the lobby ignoring case. The roster updates as players join. The app remembers the most recent seat on that installation; the join code cannot reclaim a seat. Returning to the Game menu does not remove the player from the roster.
- Everyone joins before the organizer starts the game. Starting locks the roster and settings and assigns roles privately. There are no late joins or player removals in the first version.
- Each game has exactly one Psychopath, one or more Minions, and enough Normies to outnumber the Psychopath and Minions combined. The organizer chooses the Minion count, which defaults to one. The smallest valid roster is five: one Psychopath, one Minion, and three Normies.
- The Psychopath and Minions see their own roles and who their teammates are. Normies see only their own role. The organizer can play; managing the game does not grant extra role knowledge.

## 2. Kills, death, and Targets

- After making an in-person Kill, the Psychopath records it in the app. Convex accepts it only if the game is active, the reporter is the Psychopath, the target is another living player, and no Voting Session is open. The first version has no Kill cooldown.
- The Kill immediately changes the authoritative state. Only the killed player is notified of the death. Other players do not see the death until a Voting Session opens, or until the game ends if the Kill ends it. Opening a Voting Session reveals who is alive and dead, not who killed anyone, how, or when.
- A player removed by a Kill or Exile can still discuss and nominate, but cannot cast a ballot. Exile is public when finalized.
- A dead Minion stays on the Psychopath's team and never receives a Target.
- A dead Normie privately receives their first Target when the next Voting Session opens. The Target is drawn at random from all living players, regardless of role. To win personally, the dead Normie must make the Nomination that results in their Target's Exile. A qualifying ballot alone is not a win.
- If the Target is killed or exiled without the dead Normie achieving their objective, and the game continues, assign a new Target when the next Voting Session opens. Do not change the assignment early in a way that reveals a hidden death.

## 3. Calling and opening a Voting Session

- Any player can call for a Voting Session. It opens once enough players confirm availability. By default everyone must confirm, including Dead Players; a setting can permit a specified number to be unavailable. With 12 players and an allowance of two, 10 confirmations suffice.
- While confirmations are pending, no deaths are revealed and Kills can still happen. Once the session opens, reveal the living/dead roster and pause Kills until the session ends. That roster determines who can be nominated and who can vote. Being unavailable does not remove a living player from the Majority calculation.
- After a session ends, even if no one was exiled, a cooldown must pass before another session can be called. The first session has no cooldown.

## 4. Nominations, ballots, and Exile

1. When the session opens, players can discuss and nominate during the initial nomination window. Each player, living or dead, can make one Nomination per session. Each living player can be nominated at most once, whatever the result of their ballot.
2. A Nomination starts a timed window to discuss and vote on that nominee. Only living players can vote. The ballot runs for the full window; there is no running tally. At close, anonymous mode shows only totals. Public mode also shows who voted in favour of Exile.
3. A nominee qualifies for Exile with votes in favour from at least half of all living players, rounded up: four with eight alive, five with nine. There is no abstention category; a living player who does not vote in favour counts against Exile.
4. After each ballot, open the follow-up nomination window unless all living players have already been nominated, in which case the session ends immediately. If an initial or follow-up nomination window expires without another Nomination, the session ends.
5. On session close, exile only the unique nominee with the highest qualifying vote count. If nobody qualifies or two or more nominees tie for the highest qualifying count, nobody is exiled. For example, with eight living players, counts of four and five exile the nominee with five; counts of five and five exile neither.

### Configurable defaults

| Setting | Default |
| --- | --- |
| Minion count | 1 |
| Players allowed to be unavailable | 0 |
| Initial nomination window | 5 minutes |
| Ballot window | 2 minutes |
| Follow-up nomination window | 1 minute |
| Ballot visibility | Anonymous |
| Cooldown between Voting Sessions | 1 hour |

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
