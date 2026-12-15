# Design

## Context

Squares are identified by number everywhere: in content, saved games, card effects, art tables, animation constants, the tutorial and tests. The board is drawn as a 10 by 10 ring. Corners are fixed at 0, 9, 18 and 27, and the content check insists on 36 squares and sets of exactly 3.

## Goals / Non-Goals

**Goals:** 40 squares with each colour on one side; a running game survives the update; corner numbers are written in as few places as possible.

**Non-Goals:** changing dice, prices of existing places or building rules; proving the balance (bead `monopoly-may`).

## Decisions

**1. Squares stay numbered 0 to 39 in walking order.** Movement, passing Kilometer Zero and "nearest station" already work from the length of the list. Corners sit every 10 squares. The web app's corner constants and board size are read from the content instead of being typed again, so the next change of size touches one file.

**2. Set sizes are 2 or 3.** The content check lists the expected size of each set (Maroon 2, Leaf 2, the rest 3) and also checks that all places of a colour are on one side, so a colour can never wrap a corner again. The rules already work from "all members of the set", so doubling rent and even building need no change.

**3. Colour name "Leaf", `#3f9b4f`, building cost ₱500.** It is the green in the approved sample. Baclaran uses Pandacan's price and rents, since they are a pair.

**4. Station rent becomes four values: 250, 500, 1000, 2000.** Each extra station doubles the rent, as today.

**5. Saved games are moved by place name.** Saved games gain a `board` number; a saved game without it is from the 36-square board. `upgradeState`, which already runs whenever a room loads, uses a fixed table from old number to new number and rewrites:
- each player's position, debt square and the list of places they had when they went out;
- the owned places, with their houses and mortgages;
- the place waiting to be bought, and both sides of an open trade.

All 36 old squares exist on the new board, so nothing is lost. Baclaran and PNR Tutuban start unowned. Houses already on Pandacan stay and can be sold, but its rent no longer counts Tondo and Paco; building more there needs Baclaran too.

*Alternative considered:* end running games on update. Rejected, because a room lives for days and losing a game in the middle of an evening is worse than a small table.

**6. Protocol version goes up by one.** Old pages are asked to refresh.

**7. Geometry is an 11 by 11 ring.** Corners stay 1.4 times as wide. One square goes from 1/10.8 to 1/11.8 of the board's width, about 8% smaller. Ping arrows and animations use the same geometry functions.

**8. Art.** Baclaran gets its own drawn landmark in the style of the other 21 (a generic market street, no real building). PNR Tutuban uses the station picture the other stations have. Both are shown to the owner as samples before the change is finished.

**9. Tutorial.** Its square numbers are looked up by place name, so recordings and script stay the same and a future move cannot point at the wrong square. The example game is updated the same way.

## How each risk is handled

| Risk | Handling |
| --- | --- |
| Game running during the update | Decision 5, with tests for every field and for running it twice |
| Old page open | Decision 6 |
| Bad square numbers | Server limit is taken from the board's length; test for 40 and -1 |
| Misuse, permissions, privacy | No new actions, messages or stored personal data; existing ownership tests run on the new board |
| Long names on smaller squares | Browser test at 1080p and 720p that each name stays inside its square |
| Balance | Accepted for now; bead `monopoly-may` |
| Looking like another game | `docs/CONTENT-ORIGINALITY.md` updated and the order reviewed by the owner in this proposal |

## Risks / Trade-offs

- Many tests name squares by number. They change to names through a small helper, which is a larger diff now but makes the next board change easy.
- Going back to the old version after a game has been moved over is not supported. A rollback would need that room to start a new game.
