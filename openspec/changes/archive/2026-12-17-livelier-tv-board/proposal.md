# Proposal

## Why

The TV is lively when something moves, and almost empty between turns. Completing a colour, the biggest change in a game, passes without a celebration. Getting out of Presinto and not buying a place are only a line of text, and nothing warns that the turn is nearly over.

## What Changes

**Who it is for.** Everyone watching the TV. No role gains or loses a permission.

- **Full colour:** the signs of that colour light up one by one, with the owner's name and "Rent is doubled!".
- **Presinto:** the bars open when a player gets out, and stay shut with "1 of 3 tries" when they miss.
- **Not bought:** a short "Not sold" sign, used when auctions are off.
- **The turn clock** turns red and ticks softly for the last 10 seconds.
- **Between turns,** the centre shows who is one place away from a full colour.
- **Vehicles no longer cover the name** of the place they stand on.
- **The rejoin card gets smaller,** which leaves more room for the history. Its code stays the same size.
- **Final turn** gets a proper sign.
- **TV settings:** buttons that are easier to hit with a remote, and a line that explains Motion.

**Samples first.** The owner approves pictures and short moving samples before building.

**Out of scope:** new voice lines, the winner celebration, the auction screen, and the TV gameplay fix the owner is about to describe, which gets its own change.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `game-animation`: full colour, Presinto and not-sold moments.
- `board-presentation`: between turns, the turn clock, vehicles and names, the rejoin card, final turn, TV settings.

## Impact

`apps/web` only (board and its animation plan, one soft tick sound). No engine or server change.

## What can go wrong

- **Failures:** a slow TV. New effects follow the same rules: extras are trimmed first, then Simple mode. The automatic check for heavy endless effects covers them.
- **Too much at once:** several events queue, shorten and skip as today, and the board is never more than 6 seconds behind.
- **Bad input and misuse:** nothing new is sent.
- **Permissions:** unchanged.
- **Privacy:** "one place away" uses owners, which are public. Nothing hints at cash.
- **Edge cases:** one trade completes two colours, so both are shown in turn. Eight vehicles on one square. A refresh in the middle of a moment shows the current state without replaying it. A full colour gained through a bankruptcy is shown after the player's exit.
