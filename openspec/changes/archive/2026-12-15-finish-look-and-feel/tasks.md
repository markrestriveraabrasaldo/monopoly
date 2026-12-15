# Tasks

## 1. Engine: inherited-mortgage fee

- [x] 1.1 Move debt from the turn to the player (`Player.debt`), keeping every current debt behaviour; verify all existing engine debt and bankruptcy tests pass, and add a test that an older saved state with `turn.debt` loads with the debt on the current player
- [x] 1.2 Charge the creditor 10 percent of the mortgage value, rounded up, for each mortgaged property inherited, after the bankrupt player's cash arrives, with a public `paidBank` event (`inheritFee`); verify tests for the Ermita example (fee 80, stays mortgaged), no fee for unmortgaged properties, and no fee when bankrupt to the bank
- [x] 1.3 Put a creditor who cannot pay the fee into debt settlement owing the bank, whether or not it is their turn; verify tests that they can mortgage to pay it, cannot roll or end a turn while it is open, are liquidated by the turn timer on their turn, go bankrupt to the bank if it still cannot be covered, and that another device cannot settle or cancel it
- [x] 1.4 Add a yes/no `cash` to each side of the public `traded` event; verify a test that the board view and a non-trader's messages never contain the trade's cash amounts, and that a trade without cash has both false

## 2. Art

- [x] 2.1 Draw the crown, gold/silver/bronze medals, peso coin, banknote without amount, tow truck, smoke puff, "Sira!" sign and bunting in the art module; verify a component test renders each as an SVG and the emoji check over `apps/web/src` passes
- [x] 2.2 Record the new drawings in `docs/CONTENT-ORIGINALITY.md`; verify by review that each is listed as made for this game

## 3. Words (`lib/format.ts`)

- [x] 3.1 Add the messages for going out (strip, where properties went, inherited fee), the trade summary with "+ cash", the nudge per pending action, the placard "deciding" line, and the phone result reasons; verify a test per message, including bankrupt to the bank, owning nothing, a trade without cash, an offline player's nudge and "third to go bankrupt"

## 4. Board animation (`game-animation`)

- [x] 4.1 Add the `celebrate`, `bankrupt` and `trade` plan steps and the rent `square` on `coins`, with celebration priority over earlier queued steps; verify plan tests for each event, a bankruptcy that ends the game (strip shown first, then celebrate), and that a step for an unknown player resyncs
- [x] 4.2 Render the winner celebration per motion level (parade under the plate, park and honk, podium, results); verify a test that Off and Simple produce no parade or confetti and still show the plate, reason and standings, a 2-player podium without a 3rd place, a tie with two crowns, and a board opened after the end showing results without replay
- [x] 4.3 Render the bankruptcy exit per motion level (strip, tow truck, badge flips with "+1", grey placard with BANKRUPT stamp); verify tests for bankrupt to a player, to the bank, with nothing owned, and Simple without tow truck or smoke
- [x] 4.4 Render the trade animation (plate, vehicles, cards, banknote without amount, badge flips, summary and fee lines); verify tests that no trade cash amount is ever in the board's DOM, a trade with a mortgaged property shows the fee line, and a trade without cash shows no banknote
- [x] 4.5 Render rent and bank payments with the drawn coins, the square glow and tag, and −/+ amounts on the placards, scaling 6 to 16 coins; verify tests for coin counts at 130 and 1,820, and that no balance appears during any payment
- [x] 4.6 Add idle motion (ring, engine idle, placard glow and "deciding" line) and the 20-second nudge; verify tests with a fake clock that the nudge appears at 20 seconds, disappears on action, never appears while paused, restarts after resume, says "offline" for an offline player, and that idle never changes the turn timer
- [x] 4.7 Check timing in a real browser; verify Playwright runs locally (`pnpm e2e`) that the celebration ends on the results within 15 seconds, a trade within 5, rent within 2.5, and an ordinary turn still within 4

## 5. Phones (`phone-presentation`, `trading`, `game-end`)

- [x] 5.1 Build the phone result screens (winner and others) with drawn crown and medals and the own row highlighted; verify tests for the winner, 2nd place with "third to go bankrupt", a tie, a reconnect after the end without confetti, and a reduce-motion phone without confetti
- [x] 5.2 Build the going-out screen for a bankrupt player; verify tests for its words (why, where things went, keep watching) and that game actions from an out player are refused and the screen stays
- [x] 5.3 Build the trade result: the traders' "KASUNDUAN!" card with gave/got and fee reason, and other phones' short note with "+ cash"; verify tests that the card shows amounts only to the two traders, a non-trader's note has no amount, and a trader's turn actions stay available
- [x] 5.4 Show the creditor what they received and any fee and why; verify a test for the Ermita example on Mark's phone

## 6. Wrap-up

- [x] 6.1 Run `pnpm check` and `pnpm e2e` locally and record the real output in the PR; never against the preview or live sites
- [x] 6.2 Record short local videos of each moment at Full and Simple for the owner's review
