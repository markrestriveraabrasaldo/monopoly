# Proposal

## Why

The jeepney look and feel change made the board and phones lively, but left four big moments flat on purpose: the end of the game, a player going bankrupt, a trade, and the quiet time while a player thinks. Rent also only sends five plain dots across the screen. The owner wants these moments to feel like a game night in Manila, and wants every picture in the game to be drawn for it: emoji and stock icons look "AI generated" to him.

The owner reviewed recorded samples of each moment on 2026-12-14 (made locally, not on the live game) and approved them.

While discussing bankruptcy the owner also chose to follow the classic rule for inherited mortgages, which changes one game rule.

## What Changes

**Who it is for.** Everyone in the room: players watching the TV, each player on their phone, and the host, who already controls motion (Full, Simple, Off) for the board. No new roles and no new controls.

- **Winner celebration (board).** Fiesta bunting drops in, with fireworks and confetti. The winner's vehicle, wearing a drawn crown, leads every vehicle one lap of the real squares in play order, lighting each square it passes. A large jeepney-plate sign ("KAMPEON NG MAYNILA / PANALO! / Mark wins!") and a reason pill ("Last one standing" or "Richest when time ran out") drop in early while the parade carries on underneath. The vehicles park and honk one at a time, then podium cards rise with drawn medals for 1st, 2nd and 3rd, net worth or "Bankrupt". A tie shows "It's a tie!" with every joint winner crowned.
- **Winner and results (phones).** The winner's phone: bunting, confetti, "PANALO KA! Congrats, Mark!", their crowned vehicle, their place and net worth with a one-line explanation of net worth, and the final standings with their row highlighted. Every other phone: a calmer "PANALO! Mark wins!", their own place and why ("You were the third to go bankrupt"), the standings, and "The host can start a new game from the board."
- **Bankruptcy exit (board).** A dark strip says "BEN IS OUT" and why ("couldn't pay ₱1,200 rent to Mark"). The vehicle shudders, black smoke rises, a cardboard "Sira!" sign appears, and a drawn tow truck drives in and hauls it off. Each property's owner badge flips to the creditor with a "+1 Mark" pop, and the strip adds "Ben's 3 properties go to Mark" (or "go back to the bank"). The placard turns grey with a BANKRUPT stamp and moves to the bottom.
- **Bankruptcy (phones).** The bankrupt player's phone: "Sira na! You're out of the game", why, where their properties and cash went, and that they can keep watching. The creditor's phone lists what they received and any fee they owe.
- **Inherited mortgages (rule change, classic rule).** A player who receives mortgaged properties from a bankrupt player pays the bank 10% of each one's mortgage value straight away (the same fee a trade already charges), and may lift the mortgage now or later at the normal price. If they cannot pay the fee, they go into the normal debt settlement, owing the bank. Auctions stay out of the game.
- **Trade (board).** The middle of the board darkens and a blue plate drops in: "TRADE DONE / KASUNDUAN!". The two vehicles slide in facing each other, the property cards arc across, and if cash was part of the deal a drawn peso note crosses with **no amount on it**. Each card flies to its square and the owner badge flips. A summary line stays: "Ana gave Pasay + cash · Mark gave MRT-3 Ayala", and a second line explains any 10% mortgage fee. About 4 seconds.
- **Trade (phones).** Both traders get a "KASUNDUAN!" card: what they gave, what they got (cash amounts included, only for them), and, if a fee applied, why they paid it and that the property earns no rent until the mortgage is lifted. Every other phone gets a short note with no cash amount.
- **Idle motion.** While the current player decides, their vehicle sits on a pulsing yellow ring, idles with a small engine shake and exhaust puff every few seconds, and their placard glows and says what they are deciding ("Mark is deciding whether to buy Kuryente Co-op"). After 20 seconds without an action a friendly nudge appears: "Mark, it's still your turn: buy or skip Kuryente Co-op on your phone." The bunting along the top sways slowly. The turn timer is unchanged.
- **Rent coins.** The square glows in the owner's colour with a "RENT ₱130" tag, the payer's placard shakes and shows "−₱130", 6 to 16 drawn peso coins (more for bigger rent) arc to the owner's placard, which bumps as each lands and shows "+₱130". About 2 seconds, and the next step starts while the last coins land. Tax, card and bank payments use the same coins to or from the bank.
- **Motion levels.** Full plays everything above. Simple keeps signs, strips, badge flips, placard changes, the turn ring and the nudge, without travel, parades, smoke or confetti. Off shows the end states and text at once. Reduce-motion devices behave as Simple or calmer.
- **Drawn art only.** Every icon, crown, medal, coin, banknote and vehicle is a drawing made for this game. No emoji or stock icon fonts appear on the board or phones. (The existing emoji in buttons and headings are removed in a separate small fix.)

**Out of scope:** the voice tutorial (its own change), auctions, sound for the new moments beyond the existing effects, house rules, and any change to the turn timer or game clock.

## Capabilities

### Modified Capabilities
- `game-animation`: winner celebration, bankruptcy exit, trade animation, idle motion, richer payment coins, and what each motion level keeps.
- `game-end`: the 10% fee on inherited mortgages and how the board and phones explain going out and the result.
- `trading`: the board and other phones may say that cash was part of a trade, never how much.
- `phone-presentation`: the phone screens for the result, going out, and a completed trade.
- `board-presentation`: no emoji or stock icons; every picture is drawn for the game.

## What can go wrong

**Failures**
- *Slow TV or laptop.* Parades, confetti, smoke and coins are the heaviest effects. The board already drops to Simple motion when its frame rate stays low; Simple has no travel, particles or smoke. The game is never waiting on an animation.
- *The board refreshes or reconnects during a celebration, bankruptcy or trade.* It shows the end state at once (results screen, grey placard, new owners) with no replay, as today.
- *A burst of events* (for example a bankruptcy that ends the game a second later). The existing queue shortens or skips; the board must still finish on the true state, and the winner celebration takes priority over a half-played bankruptcy exit.
- *A phone misses the result* (locked or offline when the game ends). On reconnect it shows its result screen without the opening confetti.
- *The creditor cannot pay the inherited-mortgage fee.* They go into normal debt settlement owing the bank, and the turn timer settles it automatically as it does for any debt.

**Bad input**
- An event naming a player or square the board does not know: the board drops its queue and shows the current state (existing rule).
- Very long nicknames on the plate, strip, podium and phone cards: text shrinks or wraps within the sign, never overflows.

**Misuse and abuse**
- Nothing new can be triggered by a player: every effect comes from public events the server already sends. Tapping repeatedly while the nudge shows does nothing extra.
- A player cannot avoid the 10% fee by refusing the properties: inheriting is automatic, and the fee is charged by the server.

**Permissions**
- Only the host and the board can change the motion level (existing rule). No player can start, skip or replay a celebration on other devices.
- A player who is out cannot act in the game; their phone only watches.

**User privacy**
- Cash stays secret during play. The trade animation shows that cash was included but never how much on the board or on other phones; only the two traders see the amount. Rent, tax and fee amounts are already public. No balance or running total appears on the board while the game is in progress.
- After the game ends, net worth and final cash may be shown (existing rule).
- No new personal data is collected or stored.

**Edge cases**
- 2 players (no 3rd medal), 8 players (podium shows the top 3; the phone standings list all 8), a tie for first.
- A game that ends by the clock with no bankruptcy: no tow truck, reason "Richest when time ran out".
- Bankruptcy to the bank: properties return to the bank, unmortgaged, with no fee and no "+1" pops.
- A bankrupt player who owned nothing: the strip says so and no badges flip.
- A trade with no cash, only cash on one side, release cards, or a mortgaged property on both sides.
- Idle with the game paused: no idle motion and no nudge while paused. A player who is offline: the ring and placard still show, and the nudge says they are offline.
- Two boards open on one room: each plays the same effects independently and ends on the same state.

**Accepted risks**
- Art drawn in code, not by an illustrator, as before.
- The phones' celebration and the TV's are not synchronised to the frame.

## Grill decision log (2026-12-14)

**Decisions**
- Two separate changes: this one first, then the voice tutorial.
- Winner celebration: bunting, fireworks and confetti; crowned winner leads a one-lap parade of all vehicles over the real squares; the big "PANALO!" plate drops in early and the vehicles drive under it; podium cards after the parade. Approved after five samples ("alright that's good for now").
- Phones at the end: the winner's celebratory screen and everyone else's calmer screen, both with standings. Crown and medals must be drawn, not emoji (owner rejected emoji as "AI generated").
- Bankruptcy exit: strip, smoke, "Sira!" sign, tow truck, badges flip to creditor, grey placard ("its good for now").
- Classic inherited-mortgage rule: the creditor pays 10% of each mortgage value at once; if they cannot, normal debt settlement ("go for suggestion in edge case"). Auctions out.
- Trade: "KASUNDUAN!" plate, vehicles facing each other, cards and a banknote cross, badges flip, summary line; traders' phones show gave/got and any fee. After reviewing the trading rules, cash amounts stay private: "+ cash" with no amount on the board and other phones.
- Idle motion: ring, engine idle, placard glow with what the player is deciding, nudge after 20 seconds worded for the action due, bunting sway in Full only.
- Rent: gold coins from the payer's placard to the owner's, scaled by the amount, with the square glowing and a RENT tag ("good").

**Open risks**
- None left open by the grill.

**Negative scenarios for the spec**
- WHEN the board reconnects during the winner celebration THEN it shows the final results without replaying the parade.
- WHEN a trade includes cash THEN neither the board nor a non-trading phone shows the amount.
- WHEN the creditor cannot pay the inherited-mortgage fee THEN they enter debt settlement owing the bank.
- WHEN motion is Off THEN no parade, tow truck, flight or confetti plays, and every result is still shown in words.
- WHEN the game is paused THEN no idle motion or nudge plays.
