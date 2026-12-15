# Design

## Context

See `proposal.md` for the motivation and the grill log. What exists today:

- The board turns public events into timed steps in `apps/web/src/anim/plan.ts` (pure) and plays them in `anim/stage.ts`, with a queue that shortens and skips so the board is never more than 6 seconds behind. The motion level (Full, Simple, Off) is a room setting the host and the board can change.
- `out`, `traded`, `rentPaid` and the other events already reach the board. The `out` step is a 300 ms fade; `traded` only stamps badges; `coins` sends 5 plain dots.
- The end of the game shows `phone/Results.tsx` on both the board and the phones: a heading, the reason and a table.
- Bankruptcy is `goOut` in `packages/engine/src/engine.ts`. Debt settlement lives on the current turn (`turn.debt`), so only the current player can be in debt.
- The public `traded` event lists properties and release cards per side, not cash.
- Approved samples of every moment were recorded locally as page overlays. The owner asked on 2026-12-14 that the game match them exactly, so their sizes, colours, words, timings and paths are copied value for value.

## Goals / Non-Goals

**Goals**
- Each new moment is a pure plan step plus a renderer, testable without a browser.
- The board always ends on the true public state, whatever is skipped.
- Every picture is a drawing in the art module; no emoji anywhere in `apps/web/src`.
- The one rule change (fee on inherited mortgages) lives in the engine with tests, and the board and phones explain it.

**Non-Goals**
- No animation library, canvas or WebGL. The fireworks and confetti use one 2D canvas layer that exists only during the celebration (the samples did this and ran smoothly).
- No new sounds; the existing horn and coin sounds are reused.
- No change to the turn timer, game clock or trading rules other than how a completed trade is announced.

## Decisions

### 1. New plan steps, same queue
Add steps `celebrate`, `bankrupt`, `trade` and extend `coins` with a `square` for rent. `idle` is not a step: it is a loop driven by the current turn and pause state, started and stopped by the stage, so it never sits in the queue or delays an event.
- *Why:* the queue already guarantees ordering, catch-up and convergence. Idle must not block, so it stays outside.
- *Celebration priority:* when `gameEnded` is in the queue, any steps before it are shortened to their end state, then `celebrate` plays in full. A bankruptcy that ends the game always shows its strip text for at least 1.5 seconds first.

### 2. Motion levels decide what each step draws
Each renderer takes the level. Full draws everything; Simple draws only state changes and text (plate, strip, summary line, badge flips, grey placard, ring, nudge); Off sets the end state at once. Reduce-motion devices map to Simple without the idle shake. The existing frame-rate check still drops Full to Simple.

### 3. Art: new drawings in the art module
Crown, medals (gold, silver, bronze), peso coin, banknote (no amount on it), tow truck, smoke puff, "Sira!" sign and bunting go in `apps/web/src/art/` beside the vehicles, in the same style (ink outline, palette colours). The smoke puffs and the "Sira!" sign are plain CSS shapes, as in the samples. The emoji check added by the small icon fix (a test over `apps/web/src`) covers this change too.

### 4. Board layouts reuse existing positions
The parade route uses the square centres the token layer already computes; parking is along the left column. The plate is centred on the board with a higher stacking order than the tokens, so vehicles drive under it (owner's request). Podium cards sit at the bottom of the board centre. The trade plate, vehicles and cards use the board's inner area. The nudge sits in the lower centre so it never covers the turn banner or placards.

### 5. Phones: Results grows into two screens
`Results.tsx` is split: the board keeps a results panel for after the celebration, and phones get `ResultScreen` with the winner's and the others' versions. The phone works out "why" from public data it already has: the reason the game ended, `out` events in order (bankrupt order gives "third to go bankrupt"), and net worth, which is public once the game has ended. A `GoingOut` screen shows on a bankrupt player's phone; its "where it went" comes from the public `out` event and the badge changes.

### 6. Trade announcements: cash as a yes/no
The public `traded` event gains `cash: boolean` on each side (`aGave.cash`, `bGave.cash`). Amounts stay private: each trader's phone already received the offer's full contents while it was open, so it keeps the accepted offer and shows it in the "KASUNDUAN!" card. A test asserts the board view and non-traders' messages never contain the cash amounts.
- *Alternative:* a private "tradeResult" message per trader. Not needed while the phone keeps the accepted offer; it can be added if a phone that reconnects should still see the card (it does not have to: the card is a passing confirmation, and the properties are already on their Properties tab).

### 7. Inherited-mortgage fee in the engine
In `goOut`, after cash and properties pass to a player creditor, sum `ceil(mortgageValue / 10)` over the mortgaged properties received and charge it with a `paidBank` event (`reason: "inheritFee"`). If the creditor's cash cannot cover it, they get a debt owed to the bank.

Debt settlement today hangs off the current turn. The creditor is usually not the current player, so debt moves to the player: `Player.debt: Debt | null`, with `turn.debt` replaced by a lookup on the current player. Rules for a non-current player in debt: they may sell buildings and mortgage at any time (as anyone may), the debt is paid automatically once their cash covers it, they cannot roll or end a turn while it is open, and when their turn starts in debt the existing timer liquidation applies.
- *Why:* this is the smallest change that makes "normal debt settlement" true for someone who is not on turn.
- *Risk:* moving debt from turn to player touches every debt test. The existing tests must still pass unchanged in meaning; new tests cover the creditor case.

### 8. Explaining the game
New text goes through `lib/format.ts`, like the history: the bankruptcy strip, the inherited-fee line, the trade summary, the nudge per pending action ("roll the dice", "buy or skip X", "pay or raise ₱X", "try for doubles or pay to leave Presinto"), and the phone result reasons. One function per message, each with tests, so the board, phones and history agree.

### Matching the samples

The samples were recorded on a 1920 by 1080 board, where the board is 1038 px wide. Every size in them is written as that many `--u`, one sample pixel on the current screen, so the moments look the same on any TV or laptop. The winner celebration covers the whole screen, and its last picture (sign, standings, parked vehicles) stays as the results; a board opened later shows the same picture without the motion.

While a bankruptcy or a trade plays, the board shows the old owners and placards, and the effect reveals each square's new owner as its badge flips (`duringMoment` in `anim/plan.ts`). The true state is always drawn when the step ends, however it ended.

Deliberate differences from the samples: the trade shows "+ cash" and a banknote without an amount (trade cash is private), the line saying what a player is deciding is larger so it reads from a sofa, the flags during the game hang in a strip of their own above the board instead of over it (the winner celebration keeps its own banner and the full-size board), several cards in one trade are fanned out, and on the board's left side the tow truck comes from the right.

## What can go wrong (how each is handled)

- **Slow screens:** Simple has no travel, particles or smoke; the frame-rate check already drops to Simple; the confetti canvas exists only during the celebration and stops when it ends.
- **Refresh or reconnect mid-moment:** the board shows current state with no replay (existing rule); phones show the result or going-out screen at once without confetti.
- **Bursts of events:** handled by the queue plus the celebration priority in decision 1.
- **Phone missed the end:** the result screen is derived from the current public state, not from having seen the event.
- **Creditor cannot pay the fee:** decision 7; the turn timer settles it as for any debt.
- **Bad input or unknown ids:** existing resync rule; long names shrink or wrap inside each sign, with a test using a 16-character nickname.
- **Misuse:** no new player action exists except what debt settlement already allows; the fee is charged by the server.
- **Permissions:** motion stays host or board only; out players cannot act; a device cannot settle or cancel another player's debt (test).
- **Privacy:** trade cash is a yes/no on public channels (decision 6, test); no balance appears on the board during play (existing tests extended to the new steps).
- **Edge cases:** 2 and 8 players, ties, game ending by clock, bankrupt to bank, bankrupt with nothing, paused and offline idle states each have a test.

## Migration

The engine change moves debt from the turn to the player. Saved games store the state as JSON; on load, a `turn.debt` from an older save is moved onto the current player. `PROTOCOL_VERSION` goes up, so old pages reload.

## Open Questions

None. The motion details were settled by the approved samples.
