## 1. Opening roll
- [x] 1.1 Engine: opening stage where each player rolls, ties roll again (5-round cap), no auto-roll, host roll-for-rest offered after 15 s, leaving players dropped; rolls in state, events and public view; tests
- [x] 1.2 Phone dice-only screen with shake-and-land animation; live board "Who goes first" sign with countdown; phone line and history text; unit and e2e tests
- [x] 1.9 New game: board button (two taps mid-game, one after results), host New game on the phone with a confirm, phones told who started it, board follows to the new room; stale pages reload on a protocol version mismatch; tests
- [x] 1.10 Phone: the last roll finishes its animation, then a turn order screen ("You go 2nd") with Let's play before the game; clear text for an outdated page

## 2. Look fixes
- [x] 2.1 Crisp sign edges (remove the roughening filter); test that no pixel filter is used
- [x] 2.2 Full screen button on the board and lobby screen; tests
- [x] 2.3 Select arrow drawn by the page on every phone

## 3. Checks
- [x] 3.1 test, lint, typecheck, e2e pass
