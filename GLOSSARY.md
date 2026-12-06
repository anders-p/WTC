# Within the Collective

An in-person social deduction game with a companion app for roles, game state, and voting.

## Language

**Lobby**:
The pre-game space where the organizer and players gather before the game starts. Players join with a code shared by the organizer.

**Test Lobby**:
A **Lobby** created in local Developer Mode for testing a game, with or without **Simulated Players**.

**Simulated Player**:
A player in a **Test Lobby** who is not enrolled by another person. The organiser can switch into that player’s seat to see and act as that player.

**Game Settings**:
The configurable rules for one game, set in its **Lobby** and, where allowed, changed during play. They do not carry over to another game.

**Expected Player Count**:
The total number of players the organizer plans for in the **Lobby**. The roster must match this count to start the game, but more players can join before it starts.

**Psychopath**:
The hidden role that wins when no **Normies** remain alive or when the **Psychopath** is one of the last two living players.

**Minion**:
A player who helps protect the **Psychopath** and shares their win or loss, even after death. A dead **Minion** is not assigned a **Target**.

**Normie**:
A player on the majority team. When the **Psychopath** is removed by **Exile**, all **Normies**, living or dead, win and the game ends.

**Suspicion**:
A player’s private guess about another seat’s role. It is not a role assignment and is never shared with the other players.

**Kill**:
An in-person game action by the **Psychopath**, distinct from voting a player out. The **Psychopath** records it afterward; only the killed player is notified at that point.

**Dead Player**:
A player removed by a **Kill** or **Exile**. They can discuss and nominate but cannot cast a ballot; a dead **Normie** wins by personally nominating their **Target** and having that nomination result in the target's **Exile**, ending the game. They win alone unless the same **Exile** also triggers a team win, in which case they share the win with that team.

**Target**:
A dead **Normie**'s personal **Exile** objective: a player chosen at random from the living, regardless of role, when the first **Voting Session** after the Normie's death opens. If the **Target** dies without fulfilling the dead **Normie**'s objective and the game continues, the dead **Normie** gets a new **Target** when the next **Voting Session** opens.

**Voting Session**:
A period for discussion and **Nominations** that opens once enough players confirm availability: everyone, living or dead, by default, or with a configured allowance for unavailable players. Opening it reveals who is alive or dead without revealing who killed anyone; no **Kill** can occur during it.

**Nomination**:
A player's proposal to **Exile** a living player, followed by a timed window for discussion and ballots. Per **Voting Session**, each player can make one **Nomination**, and each living player can be nominated once; the session ends after the final ballot if all living players have been nominated.

**Majority**:
At least half of the living players, rounded up. A living player who does not vote in favour is counted against **Exile**.

**Exile**:
Removal by vote at the end of a **Voting Session**, distinct from a **Kill**. The player whose **Nomination** receives the most votes is exiled only if it reached the required majority and no other nomination tied it.
