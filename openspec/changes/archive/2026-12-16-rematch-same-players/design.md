# Design

## How it works

1. The host taps "Play again". The old room checks it is the host's seat, and that the game is being played (with the confirmation) or has ended.
2. The old room creates the new room itself, server to server, with the same settings and a list of invited players. The new room seats the host at once. Only then is a running game closed, without a winner.
3. The old room sends the host's phone its new seat, the board its new address and key, and every other phone an invitation. It keeps all this, so a phone or board that connects later gets it too.
4. A phone answers over the connection it already has to the old room, which knows whose phone it is and passes the answer on. After "Yes, I'm in!" it gets its new seat and opens the new room in the same tab. A no can become a yes until the game starts.
5. The new room shows the answers to the board and to the seated phones until the game starts, then forgets them.

## Decisions

- **The old room creates the new one**, not the board. A rematch is the host's, it works while the TV is asleep, and a double tap cannot open two rooms.
- **A new room, not a reset of the old one.** Every game starts clean, as today, and a late phone can still see its old result.
- **The host is seated first**, so the host cannot change by someone else being faster.
- **Seats are not held.** An invited player's name and vehicle are kept for them until the game starts. There are eight vehicles for eight seats, so once only kept vehicles are left a new player may take one. That way an invitation never holds a seat.
- **Only while the TV is there.** If the TV's New game button already opened another game, the host's phone is told to scan that one instead.
- **No pass on the phones.** The plan gave each invitation a one-time pass. Answering through the old room needs none, so there is nothing to copy or steal: only a player's own seat can answer for that player.
- **Results first.** The host sees the result screen as today, with "Play again" on it. The rematch screens open from there, and "See results" goes back.
- **The host role after the end.** Today it passes on only while a game runs; it now also does on the result screen.

## Risks

Each item under "What can go wrong" has a scenario in the specs or a test in the tasks. Accepted: an invited player who never answers shows as "Deciding" until the game starts.
