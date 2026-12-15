# Design

## Context

- Debt lives on the player (`Player.debt`, with `for` and `square`). `charge()` creates it when cash is short. `settleDebtIfCovered()` pays it after a sale, mortgage or trade. `autoFinishTurn()` liquidates and pays it on a timeout or a host skip.
- `rentFor()` in `packages/engine/src/engine.ts` already works out rent, from a full `GameState`. The board and phones hold a `PublicView`, whose `properties` have the same shape.
- An owned square shows only the owner's badge where its price was (`Board.tsx`, `SignFace`).
- Room settings such as sound and motion are messages outside the engine, sent to sockets by the Durable Object. `{ t: "ping" }` is already the connection keep-alive.

This change starts from the branch that has the finished look and feel, after it merges. Nothing here needs new saved data.

## Decisions

### 1. Rent debts wait for `payDebt`
`settleDebtIfCovered()` returns early when `debt.for === "rent"`. A new action `payDebt` (actor on their own turn) refuses `not_in_debt` when nothing is owed and `not_enough_cash` when short; otherwise it pays through the same code, so the `debtPaid` event, the coins, doubles and the rest of the turn are unchanged. `autoFinishTurn()` pays directly.
- *Only rent waits*, as the owner asked. All other debts keep the automatic path and its tests.
- *Why not a flag on the debt:* `for` already says it, and saved games need no upgrade. A debt saved by an older version is always short of cash, so it simply starts waiting.

### 2. Money raised for rent cannot be dodged
While a player owes rent and `cash >= amount`, `declareBankruptcy` is refused with a new reason `can_pay`. In `executeOffer()`, a party who owes rent and could pay before the trade must still be able to pay after it, including the trade fee; otherwise the offer closes as `failed`, exactly like today's "no longer valid" case, so the other player learns nothing. Players who are still short trade as they do today.

### 3. One rent function for the engine, board and phones
Split `rentFor()` into `rentQuote(properties, square)`, which returns `{ kind: "amount", amount }`, `{ kind: "perPip", multiplier }` or `{ kind: "none" }` from public ownership only. `rentFor()` uses it, so the rent shown and the rent charged cannot drift apart. The board passes it the animated view (`shown.pub`), so a square's rent changes at the same moment as its badge or houses.

### 4. Board square layout
The badge keeps its line and the rent goes beside it as a small word over the amount ("Rent" over "₱13,640"), in the square names' narrow lettering. This keeps the word "Rent" for new players and fits every square at the TV minimum. The Mortgaged stamp moves onto the colour band (or the picture) so it never covers "No rent". The readability browser test covers the highest rent on the longest name.

### 5. Property card
A new `PropertyCard` sheet in `apps/web/src/phone/` reads everything from `manilaContent`, the public view and `rentQuote()`. Its layout is our own painted route-sign style with the square's drawing, not another game's title deed. The Hand signs and a Details button on each Manage row open it.

### 6. Rent to pay panel
A `RentDue` component is shown on Hand and Properties when the player's own debt is for rent. It uses the private view's cash, so no new data is sent. Sell and Mortgage buttons show the amount they bring in at all times. Motion is limited to the existing cash counter.

### 7. Ping is a room message, not a game action
Client to server: `{ t: "point", at: "token" | number }`. Server to the board: `{ t: "pointed", seat, at }`. It is named `point` in code because `ping` is taken. The server checks the seat, that the game is being played and not paused, that it is this seat's turn, that the number is an ownable square, and the 2-second gap (kept in memory; losing it on a restart is harmless). It answers the phone with an acknowledgement or a reason.
- *Why not an engine action:* it changes no game state, so it must not be saved, replayed or put in the history.
- The board draws it in its own layer above the tokens: the rest of the board dimmed, the square outlined in the player's colour, and a small route sign with their vehicle pointing at it from the middle of the board. (The first version's large pulsing rings were replaced at the owner's request.) The owner chose this over the same sign without the dimming. On Full the dimming fades in and out and the sign nudges towards the square; Simple, reduce-motion and Off show both still. A new ping replaces the previous one. It plays one short existing horn sound if board sound is on.

### 8. Versions
`PROTOCOL_VERSION` goes up by one so a page left open from before is asked to reload. If the voice tutorial merges first, this takes the next number after it.

## How each risk is handled

| Risk | Handling |
| --- | --- |
| Disconnect while raising rent | Debt is already saved state; panel derives from it |
| Never pays, timer off | Existing nudge, host skip and offline controls |
| Ping during animation or reconnect | Own layer, shown position, dropped if late, never saved |
| Bad square, wrong player, spam | Server checks in decision 7, each with a test |
| Dodging the rent | Decision 2 |
| Cash leaking | No new field in the public view; test that the board's messages are identical before and after the player has enough, apart from the sale itself |
| Text too big for a square | Decision 4 and the browser test |
| Rent shown differs from rent charged | Decision 3, with a test over every property and level |

## Risks / Trade-offs

- Other players can estimate whether someone has enough from public sales. That is already true today and is accepted.
- Two rules for debts (rent waits, the rest is automatic) is slightly uneven. The phone's words say which is happening each time.
- The tutorial script has a chapter on money trouble and one on the phone. Its lines must be checked against this change before any audio is recorded.

## Rollback
Revert the pull request. A game saved with a covered rent debt would be paid by the old code at the next sale, or by the timer.
