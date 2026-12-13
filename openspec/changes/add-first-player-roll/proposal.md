## Why

Today the server shuffles the turn order in secret, so nobody sees why one player goes first. In the classic tabletop version of this genre, everyone rolls the dice at the start and the highest roll goes first. Mark asked for that, and showing the rolls also explains the order to new players (AGENTS.md, "Explain the game on screen").

The same PR carries three small look fixes Mark found on the preview: rough sign edges looked pixelated on a large TV, the board had no full-screen button, and select arrows sat in odd places on phones.

## What Changes

- When the host starts the game, the server rolls two dice for every player. Highest total goes first, then the next highest, and so on. Tied players roll again among themselves (up to 5 rounds, then they keep the order they joined in).
- The board shows a "Who goes first" sign with each player's dice and place until the first roll of the game; each phone says where its roll put the player; the history says who rolled highest.
- Board sign edges use a crisp vector border instead of the SVG roughening filter, a Full screen button sits in the board's settings and on the lobby screen, and select boxes draw their own arrow.

## Capabilities

### New Capabilities

### Modified Capabilities
- `turn-play`: the turn order comes from an opening roll that everyone can see.

## Who it is for

Every player and the host. Out of scope: letting each player tap to roll for order on their own phone (it would add a waiting step and a timeout to the start of every game).

## What can go wrong

- **Endless ties:** a tie that keeps tying would stall the start. Re-rolls stop after 5 rounds and tied players keep their join order; a test covers a dice source that always ties.
- **Fairness:** the dice come from the same server randomness as every other roll; phones cannot influence them.
- **Old saved games:** games saved before this change have no opening rolls; the board simply shows no "Who goes first" sign for them.
- **Full screen refused:** browsers can refuse full screen (no gesture, iPhone Safari); the button is hidden where unsupported and a refusal leaves the page unchanged.

## Impact

`packages/engine` (start action, `started` event, public view), `apps/web` board centre, phone hand, history text, board styles, a new full-screen button.
