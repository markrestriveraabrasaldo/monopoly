# Design

## How it works

1. The host taps "Play again". The old room checks it is the host's seat, and that the game is being played (with the confirmation) or has ended.
2. The old room creates the new room itself, server to server, with the same settings and a list of invited players. The new room seats the host at once. Only then is a running game closed, without a winner.
3. The old room sends the host's phone its new seat, the board its new address and key, and every other phone an invitation with its own one-time pass. It keeps all this, so a phone or board that connects later gets it too.
4. "Yes, I'm in!" opens the new room in the same tab and uses the pass to take a seat with the same name and vehicle. "Not this time" uses it to say no. The pass still works for changing a no into a yes until the game starts.
5. The new room shows the answers to the board and to the seated phones until the game starts, then forgets them.

## Decisions

- **The old room creates the new one**, not the board. A rematch is the host's, it works while the TV is asleep, and a double tap cannot open two rooms.
- **A new room, not a reset of the old one.** Every game starts clean, as today, and a late phone can still see its old result.
- **The host is seated first**, so the host cannot change by someone else being faster.
- **Seats are not held.** An invited player's name and vehicle are kept for them until the game starts, unless eight others have joined.
- **Results first.** The host sees the result screen as today, with "Play again" on it. The rematch screens open from there, and "See results" goes back.
- **The host role after the end.** Today it passes on only while a game runs; it now also does on the result screen.

## Risks

Each item under "What can go wrong" has a scenario in the specs or a test in the tasks. Accepted: an invited player who never answers shows as "Deciding" until the game starts.
