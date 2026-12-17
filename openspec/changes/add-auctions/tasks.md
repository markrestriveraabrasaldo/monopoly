# Tasks

## 1. Samples

- [ ] 1.1 Pictures of the TV and the phone for start, highest bidder, outbid, can't afford, won, and no bids, plus a short moving sample; the owner approves them

## 2. Rules (engine)

- [x] 2.1 Setting, with old saves read as off; tests for default, host only, wrong value and rematch
- [x] 2.2 Start after Don't buy and after the turn timer; tests for on, off, doubles, and a player who can't afford the place
- [x] 2.3 Bid and pass; tests for too low, too much, not whole, same amount twice, after passing, owing money, out of the game and the highest bidder
- [x] 2.4 Ending by time, by everyone passing and by the 90-second limit; tests, also for no bids
- [x] 2.5 Other actions refused while it runs; tests for each, and that open offers survive
- [x] 2.6 Leaving, pausing, game clock at zero and final turn; tests
- [x] 2.7 Bankrupt to the bank: one after another, the host's skip, and none when the game is over; tests
- [x] 2.8 Views and history; tests that no cash and no "can't afford" reaches another device

## 3. Server

- [x] 3.1 Messages, protocol version and the auction clock in the alarm; tests for restarts, two bids at once, the TV or an unseated device trying to bid, and malformed amounts

## 4. Screens, copied from the samples

- [x] 4.1 TV auction with its sounds and calm versions; tests
- [x] 4.2 Phone auction on every tab; tests for each state, reconnecting, and 320 pixels
- [x] 4.3 Lobby setting with its one-line explanation, and the words on Don't buy; tests with the setting on and off
- [x] 4.4 Help topic in both languages with its recorded line; tests that its example matches the engine

## 5. Wrap-up

- [ ] 5.1 Teach the simulator to bid, compare on and off, and show the owner the numbers
- [x] 5.2 Browser test with four phones: not bought, two bidders, one passes, the winner owns the place, and no cash on the TV
- [ ] 5.3 Compare with the samples side by side, show the owner, then `pnpm check` and `pnpm e2e` locally
