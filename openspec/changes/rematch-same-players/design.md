# Design

## How it works

1. The host taps "Play again with everyone", which asks the room for a rematch, or someone presses "New game" on the board.
2. The room tells the board. The board creates a room as today, now with the old game's settings, and keeps its keys.
3. Before it leaves, the board sends the new room's id and join code to the old room. The old room checks the sender is its board and the game has ended, stores the first invitation only, and sends it to every seated phone. Phones that connect later get it after their welcome.
4. "Join the rematch" opens the new room in the same tab and joins with the same name and vehicle. If that is refused, the join screen opens with the name filled in.

## Decisions

- **A new room, not a reset of the old one.** Every game then starts clean, as today, and a late phone can still see its old result. Resetting would have to clear seats, secrets, journal and clocks safely.
- **The old room delivers the invitation.** Phones are already connected to it, so no scan is needed.
- **First to join is the host.** Keeping the same host would need proof passed between rooms. The host's own phone joins at once after "Play again", so in practice the host stays the host.
- **The TV remembers who was invited** only to draw their seats. It comes from the old game's public player list and is not sent to the new room.
- **"Not this time" stays on that phone.** The phone keeps showing its result and can still change its mind.

## Risks

Each item under "What can go wrong" has a scenario in the specs. Accepted: an invited player who never answers stays shown as invited until the game starts.
