# Proposal

## Why

The start page was nearly empty and did not say how the game works. If the TV's browser closed during a game, the board could only come back through its exact link. The owner asked for a richer page and picked three suggestions: continue the last game, show the last champion, and watch how to play.

## What Changes

1. **New look:** the board's own title, a picture of the real board and a phone, how to play in three steps, and a Manila street with moving traffic.
2. **Continue last game:** a button that reopens the unfinished game this screen was showing.
3. **Last champion:** who won the last finished game on this screen, and what they were worth.
4. **Watch how to play:** the existing guided tour, in Taglish or English, before anyone joins.
5. A board whose room is gone has a button to the start page.

## Who it is for

Whoever sets up the shared screen, and newcomers watching it. No role gains or loses a permission.

## Out of scope

- A rematch with the same players without scanning again. That is a separate change.
- A history of more than one game, or the champion on other devices.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `game-persistence`: continuing from the start page.
- `game-room`: the way back from a room that is gone.
- `game-tutorial`: the tour from the start page.
- `board-presentation`: the start page's look and the last champion.

## Impact

`apps/web` only. No server, protocol or rule change.

## What can go wrong

- **The room was deleted** after 24 hours without play. The button is hidden once this screen last saw the game 24 hours ago. If the room is gone anyway, the board says so and leads back to the start page.
- **Privacy.** The nicknames, the winner's final worth and the board's key stay in this browser's storage and are sent nowhere. The worth is already public at the end of a game. On a shared or borrowed TV the next person can see the last nicknames and reopen that board, which shows no cash. This is accepted: opening the browser's history does the same today.
- **Private browsing, or damaged storage.** The page works and offers only a new game.
- **A shared win** names every winner and gives no amount.
- **No sound.** The tour shows its captions, as in the lobby.
- **A weak TV.** The only movement is one strip sliding along. It stops for anyone who asked for reduced motion.
