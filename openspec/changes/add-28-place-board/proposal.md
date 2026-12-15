# Proposal

## Why

On the board today some colours wrap around a corner: Sky sits on both sides of Presinto, Mango on both sides of Luneta, and Gold on both sides of Huli Ka!. On the TV this makes a colour look split and hard to read. The owner also wants 28 places to buy instead of 26, so there is a little more to own and trade.

## What Changes

- The board grows from 36 to 40 squares, with corners at 0, 10, 20 and 30. It has 28 places to buy: 22 districts, 4 train stations and 2 utilities.
- **Every colour stays on one side of the board**, two colours per side.
- Two new places: **Baclaran** (district, ₱800) and **PNR Tutuban** (station, ₱2,000). Two new card squares: one Tsismis and one Suerte.
- A new 8th colour, **Leaf** (green), for Pandacan and Baclaran. Maroon becomes a pair (Tondo and Paco). The other six colours keep 3 places each, including Navy, as the owner decided.
- Owning all 4 stations charges ₱2,000 rent. The rent for 1, 2 and 3 stations stays ₱250, ₱500 and ₱1,000.
- Everything else keeps its price, rent and card text. Cards that send a player to Quiapo, Intramuros or Bonifacio Global City follow those places to their new squares.
- A game saved on the old board carries on: everyone's token, places, houses and mortgages move to the same named squares on the new board.

### The order, from Kilometer Zero

| Side | Squares |
| --- | --- |
| Bottom (0 to 9) | Kilometer Zero, Tondo, Paco, Tsismis, Pandacan, Barangay Clearance Fee, LRT-1 Carriedo, **Baclaran**, Suerte, Kuryente Co-op |
| Left (10 to 19) | Presinto, Sampaloc, Santa Mesa, LRT-2 Recto, Quiapo, Tsismis, Binondo, Intramuros, Suerte, Ermita |
| Top (20 to 29) | Luneta Rest Stop, Malate, Pasay, Cubao, **PNR Tutuban**, Eastwood, Kapitolyo, Tubig Works, Ortigas, **Tsismis** |
| Right (30 to 39) | Huli Ka!, Rockwell, Greenhills, Alabang, **Suerte**, Salcedo Village, MRT-3 Ayala, Traffic Fine, Bonifacio Global City, Forbes Park |

## Who it is for

Everyone in a room: players watching the TV and using their phones. No role gains or loses any permission.

## Out of scope

- **Balance testing.** The owner asked for a simulation of many games, including a fairness test of the dice, after checking the tutorial voices. It is tracked as bead `monopoly-may`. Prices, rents and positions here may change because of it, in a change of their own.
- Any change to the dice, starting cash, pay for passing Kilometer Zero, building rules or the 24 cards' text.
- New voice recordings. No tutorial line says how many squares, places or stations there are.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-presentation`: 40 squares, each colour on one side, art for the new places.
- `turn-play`: rent for up to four stations.
- `phone-presentation`: property cards explain colours of two and four stations.
- `game-persistence`: a game saved on the 36-square board carries on.

## Impact

- `packages/engine`: board content, content checks, station rent, moving saved games over, protocol version.
- `apps/server`: the largest allowed square number.
- `apps/web`: board geometry, art tables, animation constants, ping arrows, tutorial square numbers and example game.
- Tests that name a square by number, in all three packages and `e2e/`.
- `docs/CONTENT-ORIGINALITY.md`.
- **Depends on PR 21** (voice tutorial), because the tutorial points at squares by number. Build this after PR 21 is merged.

## What can go wrong

- **A game is running during the update.** Old square numbers mean different places on the new board. The saved game is moved over once, by place name, before anyone can act. See the design.
- **An old page is still open.** A phone or TV with the old board would draw the wrong squares. The protocol version goes up, so it is told to refresh, as today.
- **Bad input.** The server refuses square numbers outside 0 to 39. Every buy, build and trade is still checked against what the player really owns.
- **Misuse and permissions.** Nothing new to act on and no new messages. A player still cannot buy, build on or trade a place that is not theirs.
- **Privacy.** No new data is stored or shown. Cash stays off the TV.
- **Smaller squares on the TV.** Squares get about 8% smaller. Long names must still fit, which is tested, and samples are shown to the owner first.
- **Balance.** Accepted for now: two cheap pairs are quicker to complete, four stations earn more, and laps are longer. The simulation follows.
- **Looking like another game.** A 40-square loop with 28 places is the same size as the best known game of this kind. The order of squares, names, card text, colour names, art and rents stay our own, and no square list is copied. The originality checklist is updated and checked again. The owner chose this size knowing it.
