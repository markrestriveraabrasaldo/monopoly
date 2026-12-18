# Proposal

## Why

Mark played with friends on a Toshiba TV on 2026-12-18. The board was sometimes a little slow. YouTube songs sometimes stopped after less than a minute and the next one started. New players who were short of cash used up their whole turn without deciding, so the game sold and mortgaged for them. Eight players was too crowded.

Measurements on a slowed copy of the TV page (four to six times slower than a laptop) showed:

- The turn clock and the game clock redraw the whole board twice a second.
- The YouTube player is the largest cost: about 28 MB of memory against about 3.5 MB for the whole board, and about three times the board's work.
- The rent coins make the most drawing work of any moment (about 13% of the time while they fly), because the cards' glow and colour are repainted on every frame.
- The winner party uses the most picture memory (about 20 MB, 59 moving pieces), but only at the end.
- The board already leaves out small extras and then switches to Simple when a screen is very slow (frames over 40 ms), but a TV that is only a little slow never reaches that.

## What Changes

**Who it is for.** Everyone at the table, and mostly new players and weaker TVs. No role gains or loses a permission.

On every screen, with no visible change:
- **Clocks** redraw only their own numbers.
- **Rent coins** look the same but are drawn without repainting the cards on every frame.

Only on a TV that measures as weak (Mark: "only do some of it if you measure the TV is weak, not in all TV"):
- **Earlier trimming:** the small extras are left out once frames typically take over 25 ms (under 40 a second), not only over 40 ms. Trimming now also stills the turn ring's pulse and the vehicle's idle shake. Switching to Simple stays at 40 ms, with its message, as today.
- YouTube keeps its normal quality on every TV (Mark asked for that).

Songs:
- **One more try:** when YouTube reports that a song broke while playing (error 5), the board plays it again from where it stopped. Only a second failure skips it.
- **Skips are listed** in Settings on the board, with the song, the second it stopped and the reason, so the next game shows what happened.

Short of cash (samples approved, section 52):
- **60 extra seconds** once per turn when the player on turn first falls short and the turn timer is on.
- **A clock on Rent to pay**, red in the last 10 seconds, saying what the game will do for the player when the time is up.
- **Raise it for me:** a button that first shows what will be sold or mortgaged, then does it and pays. It shows only when that covers the debt.
- **The TV** says how long the player has left.

Six players at most:
- A room takes 6 players. The seventh phone is told the game is full. The QR page counts to 6 and says when it is full. The start page says 2 to 6 players.

**Out of scope:** lowering YouTube's quality, changing the approved look of any animation on a TV that is not weak, games already running with 7 or 8 players (they play on).

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `game-animation`: earlier trimming on a weak screen, and lighter rent coins.
- `board-presentation`: clocks that redraw only themselves, the time left to raise cash.
- `game-sound`: one more try for a song, and the list of skipped songs.
- `turn-play`: extra time when short of cash, and Raise it for me.
- `phone-presentation`: the clock and the button on Rent to pay.
- `game-room`: six players at most.

## Impact

`packages/engine` (players limit, extra time, raise plan and action), `apps/web` (clocks, coins, trimming, music, Rent to pay, lobby, join, start page, sandbox), tests in all three, and the sandbox moments.

## What can go wrong

- **Failures:** a song that keeps failing is still skipped after the second try, and after several in a row the game's own tune comes back, as today. Lost connection during Raise it for me: the server does it all at once or not at all, and a repeated press finds no debt and is refused.
- **Bad input and misuse:** Raise it for me is refused for anyone but the player who owes, when there is no debt, and when selling everything would not cover it (that would make the player bankrupt by surprise). The extra time is given by the server once per turn and cannot be asked for.
- **Permissions:** only the debtor can press Raise it for me. The skipped-song list shows only song titles, which the board already shows.
- **Privacy:** nothing new is stored about players. The skip list lives in the board's memory and is gone on reload.
- **Edge cases:** a fast TV is never trimmed by the new limit, because it needs three slow checks in a row during motion; someone who chose Full by hand is never trimmed, as today. A player who falls short twice in one turn gets the extra time only once. The timer is off: no clock, no extra time, and Raise it for me still works. A debt from a card on someone else's turn: no clock on that phone, Raise it for me still works. A seventh phone opened before the limit changed: the join is refused by the server.

## Added after Mark's review (2026-12-18)

- The host can pass the host from the lobby, with the same card as in Options.
- The sign between turns for builds and sales says MGA NAGANAP! ("what happened") in place of MAY GALAW!.
- A 320-wide phone no longer breaks "mortgage" in the Rent to pay buttons.
