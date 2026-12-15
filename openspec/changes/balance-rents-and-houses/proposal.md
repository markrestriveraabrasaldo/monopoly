# Proposal

## Why

The colours are not equally strong. In 30,000 simulated four-player games on the 28-place board, the player who first completed Sky won 69% of the time, and the player who first completed Navy won 21%. An even chance is 25%, and completing a colour should help about the same whichever colour it is. The owner saw these results and asked for this plan.

## What Changes

- **Tondo and Paco:** all rents go up by half. They become the same as Pandacan and Baclaran.
- **Sky:** a house costs ₱750 instead of ₱500.
- **Chili and Gold:** a house costs ₱1,000 instead of ₱1,500.
- **Navy:** a house costs ₱1,000 instead of ₱2,000.

| Place | Amount | Now | New |
| --- | --- | --- | --- |
| Tondo, Paco | Rent, land only | ₱40 | ₱60 |
| | 1 house | ₱200 | ₱300 |
| | 2 houses | ₱560 | ₱840 |
| | 3 houses | ₱1,520 | ₱2,280 |
| | 4 houses | ₱2,000 | ₱3,000 |
| | Tower | ₱2,480 | ₱3,720 |
| Sky | One house, or the step to a tower | ₱500 | ₱750 |
| Chili, Gold | One house, or the step to a tower | ₱1,500 | ₱1,000 |
| Navy | One house, or the step to a tower | ₱2,000 | ₱1,000 |

Selling a house still gives back half its price: ₱375 for Sky and ₱500 for Chili, Gold and Navy.

### What the simulation says

How often the first player to complete a colour goes on to win (4 players, 90 minutes, 30,000 games on each board):

| Colour | Now | New |
| --- | --- | --- |
| Maroon | 34% | 44% |
| Leaf | 50% | 48% |
| Sky | 69% | 55% |
| Rose | 60% | 56% |
| Mango | 53% | 49% |
| Chili | 34% | 51% |
| Gold | 31% | 49% |
| Navy | 21% | 48% |

The colours also came closer together with 3 players, 6 players, slower turns and players who trade more. Games with at least one bankruptcy went from 49% to 57%.

## Who it is for

Everyone in a room. No role gains or loses any permission.

## Out of scope

- The price of any place, every other rent, stations, utilities, fees, cards and starting cash.
- The number of places in a colour. Navy stays at 3, as the owner decided.
- Giving later players more starting cash. The simulation found a small advantage for going first (28% against 22% for the last of four); the owner can decide on it separately.
- The release card changes, which get a plan of their own.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `property-management`: what a house costs in each colour, and what selling one gives back.
- `turn-play`: the rent for Tondo and Paco.
- `game-persistence`: a saved game carries on with the new amounts.

## Impact

- `packages/engine`: the board's amounts in `content/manila.ts`, and the protocol version.
- Phone property cards, Manage, the trade screen, the TV, help and the tutorial read these amounts from the board content, so their screens follow on their own. Tests check this.
- No tutorial voice line says a changed amount, so nothing needs recording. This is checked again in the tasks.
- **Uses the simulator in PR 31** for the final check, so PR 31 is merged first.

## What can go wrong

- **Simulated players are not your friends.** They follow simple habits, and the length of a turn is a guess. The comparison between colours is more reliable than the exact numbers. The amounts are easy to change again after real games.
- **More bankruptcies.** Chili, Gold and Navy become cheap to build and have high rents, so more games reach a bankruptcy. This is accepted: it was about half of games before and slightly more after.
- **A game is running during the update.** It carries on with the new amounts. Houses stay. Someone who paid ₱2,000 for a Navy house gets ₱500 when selling it instead of ₱1,000, and someone with Sky houses gets ₱375 instead of ₱250. Updating between games avoids this.
- **An old page is still open.** A phone could show the old price and the game would charge the new one. The protocol version goes up, so old pages are told to refresh before they can act.
- **Not enough cash.** A Sky house costing more means a player with ₱500 to ₱749 can no longer build there. The phone says why, as it does today.
- **Bad input, misuse and permissions.** No new action or message. The server still works out every amount itself and ignores any amount a phone sends.
- **Privacy.** No new data is stored or shown.
- **Looking like another game.** The new amounts come from our own simulation and are not copied from any other game.
