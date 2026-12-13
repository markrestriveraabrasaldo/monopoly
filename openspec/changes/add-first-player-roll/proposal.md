## Why

Today the server shuffles the turn order in secret, so nobody sees why one player goes first. In the classic tabletop version of this genre, everyone rolls the dice at the start and the highest roll goes first. Mark asked for that, and showing the rolls also explains the order to new players (AGENTS.md, "Explain the game on screen").

The same PR carries three small look fixes Mark found on the preview: rough sign edges looked pixelated on a large TV, the board had no full-screen button, and select arrows sat in odd places on phones.

## What Changes

- When the host starts the game, each phone shows only two big dice and a Roll button. Tapping it shakes the dice and lands them on the player's roll (the numbers still come from the server). Highest total goes first, then the next highest. Tied players roll again on their phones (up to 5 rounds, then they keep the order they joined in).
- Nothing is rolled automatically. If someone hasn't rolled after 15 seconds, the host's phone says who and offers "Roll for them and continue" or "Start a new game".
- New game: on the board (two taps mid-game, one after the results) and for the host in the phone's Host controls, with a confirm. Every phone is told who started the new game and to scan the new QR code; the board opens the new game.
- A page left open from before an update is told to reload, so phones never run a stale version.
- The board shows a live "Who goes first" sign: each player's dice as they roll, "Rolling…" for those still to roll, ties, and who it is still waiting for. It stays until the first move. Phones and history say where each roll put the player.
- Board sign edges use a crisp vector border instead of the SVG roughening filter, a Full screen button sits in the board's settings and on the lobby screen, and select boxes draw their own arrow.

## Capabilities

### New Capabilities

### Modified Capabilities
- `turn-play`: the turn order comes from an opening roll that everyone can see.

## Who it is for

Every player and the host.

## What can go wrong

- **Endless ties:** a tie that keeps tying would stall the start. Re-rolls stop after 5 rounds and tied players keep their join order; a test covers a dice source that always ties.
- **A phone that never rolls:** asleep, disconnected or ignored. The start waits; the host is offered a choice after 15 seconds, and only the host can roll for others or start over.
- **A stray New game tap:** mid-game the board needs a second tap, and the host's phone asks to confirm, saying everyone will rejoin with a new code.
- **A stale page after a deploy:** the hello carries a protocol version; an older page is told to reload once (with a guard against reload loops).
- **A player leaving during the roll:** they are dropped from the order and play starts once the rest have rolled.
- **Rolling twice or out of turn:** a second roll, or a roll by a player who isn't in a tie, is refused.
- **Clocks:** the game clock does not run while players roll for the first turn.
- **Fairness:** the dice come from the same server randomness as every other roll; phones cannot influence them.
- **Old saved games:** games saved before this change have no opening rolls; the board simply shows no "Who goes first" sign for them.
- **Full screen refused:** browsers can refuse full screen (no gesture, iPhone Safari); the button is hidden where unsupported and a refusal leaves the page unchanged.

## Impact

`packages/engine` (start action, `started` event, public view), `apps/web` board centre, phone hand, history text, board styles, a new full-screen button.
