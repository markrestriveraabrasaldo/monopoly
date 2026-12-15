# Proposal

## Why

Every new game has its own room, so after each game everyone must scan a new QR code. Each scan opens another tab on the phone, and players end up with many old ones. The owner wants a rematch with the players who are already there, without scanning, where each player decides whether to join again.

## What Changes

1. **Only the host starts a rematch, from their phone.** After a game, "Play again" is on the host's result screen.
2. **It also works in the middle of a game.** In Host controls, "Start over" gets two choices: "New game with same players" (same players, no scanning) and "New game with a new QR code" (a different group). Both ask first, because the current game ends without a winner.
3. **Every other phone gets an invitation in the tab it already has:** "Yes, I'm in!" or "Not this time". One tap joins with the same name and vehicle, and each player can change both in the lobby. A player who said no can still join until the game starts.
4. **The TV and the host's phone show everyone's answer:** in, deciding or not this time.
5. **Nobody has to wait.** The host can start once two players are in. Someone who never answered is left out.
6. **The turn timer, the time limit, the sound and the music playlist carry over.** The host can still change them in the lobby.
7. **A look of its own:** a blue "REMATCH!" sign with the players' vehicles lined up on the road.

The TV's settings also offer "New game with same players", which asks the host on their phone. The TV's own "New game" button stays, and opens an empty lobby that everyone scans, for when no host's phone is around.

## Decisions by the owner (2026-12-16)

- The host always starts the rematch, also in the middle of a game and from the settings.
- The TV shows who agrees and who does not.
- The host can start without someone who never answers.
- The rematch screens get a richer design; samples were made for each.
- Players can change their name and vehicle for the rematch.
- Starting with the same players is also offered in the TV's settings.

## Who it is for

The host who wants another round, and everyone who played. The host of the old game is the host of the rematch. No role gains a permission it lacks today: the host can already close a game.

## Out of scope

- Merging tabs that are already open on a phone. A web page cannot close or find other tabs.
- Accounts, saved groups, or inviting people who were not in the last game.
- Scores across several games.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `turn-play`: starting a new game invites the players instead of telling them to scan.
- `game-room`: rejoining from an invitation, and settings that carry over.
- `phone-presentation`: the result screen's next step.
- `board-presentation`: invited players in the lobby.

## Impact

- `apps/server`: the old room creates the new one, seats the host, invites the other players and passes their answers on.
- `packages/engine`: message types and the protocol version.
- `apps/web`: result screen, Host controls, invitation, join screen, lobby on the TV, help text about new games.

## What can go wrong

- **Someone else starts it.** The server accepts a rematch only from the host's seat. Other phones and the board are refused.
- **The host ends a running game by accident.** It asks first and says the game ends without a winner.
- **The host's phone is gone after the game.** The host role passes on after 2 minutes, as during a game, so someone else can start the rematch.
- **Answering for someone else.** Each invitation has its own one-time pass, so a phone can only answer for its own player.
- **A player who was removed or who left** gets no invitation. A player who went bankrupt does.
- **A phone is asleep or offline.** The old room keeps the invitation for as long as the room exists, so the phone shows it when it wakes up. If the new game has started by then, it says so.
- **The name or vehicle was taken.** Both are kept for an invited player until they say no or the game starts. If someone who said no changes their mind and theirs is gone, the join screen asks for another choice.
- **The room is full.** The phone says so. An invitation does not hold a seat, so nobody who never answers can block a game.
- **A double tap.** One new room is opened, and later taps change nothing.
- **The new room cannot be created.** The host's phone says so and can try again. A running game is closed only after the new room exists.
- **The TV is asleep or offline.** It opens the new lobby as soon as it reconnects. The phones carry on without it.
- **Privacy.** Names, vehicles and the answers are shown to the room, which the owner asked for. No cash or old seat secret is passed on, only the board gets the new board key, and each player gets a fresh seat secret.
- **An old page is still open.** The protocol version goes up, so it is told to refresh.
