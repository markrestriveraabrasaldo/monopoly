# Proposal

## Why

Every new game has its own room, so after each game everyone must scan a new QR code. Each scan opens another tab on the phone, and players end up with many old ones. The owner wants a rematch with the players who are already there, without scanning, where each player decides whether to join again.

## What Changes

1. **The host's result screen gets "Play again with everyone".** The board's "New game" button does the same.
2. **Every other phone gets an invitation in the tab it already has:** "Mark wants a rematch!" with "Join the rematch" and "Not this time". One tap joins with the same name and vehicle.
3. **The TV opens the new lobby** with the QR code for new people, and shows who was invited and has not joined yet.
4. **The turn timer, the time limit, the sound and the music playlist carry over.** The host can still change them in the lobby.
5. The same invitation appears when the host or the board closes a game in progress to start a new one.

## Who it is for

Players of a game that just ended, and the host who wants another round. The first player to join the new lobby is its host, as today, and can hand the role over.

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

- `apps/server`: one message from the board to its old room, which passes the new room's join code to that room's seats; starting settings when a room is created.
- `packages/engine`: message types and the protocol version.
- `apps/web`: result screen, closed-game screen, join screen, lobby on the TV, help text about new games.

## What can go wrong

- **Someone sends a false invitation.** Only the board of the old room can send one, and only after that game has ended. Players' phones cannot.
- **A player who was removed or who left** gets no invitation. A player who went bankrupt does.
- **A phone is asleep or offline.** The old room keeps the invitation for as long as the room exists, so the phone shows it when it wakes up. If the new game has started by then, it says so.
- **The name or vehicle was taken** by someone who scanned first. The join screen opens with the name filled in and asks for another choice.
- **The room is full.** The phone says so. An invitation does not hold a seat, so nobody who never answers can block a game.
- **Double tap, or the host and the TV both press.** One new room is opened, and later presses change nothing.
- **The board cannot reach the server.** It says so and offers to try again. Nobody is invited to a room that does not exist.
- **Privacy.** The invitation holds only the new room's join code, which the TV shows to the whole room anyway. No seat secret, cash or board key is passed on. Each player gets a fresh seat secret.
- **An old page is still open.** The protocol version goes up, so it is told to refresh.
