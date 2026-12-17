# Tasks

## 1. Samples

- [ ] 1.1 Pictures of the TV between turns and the phone while waiting, after agreeing, and on the player's own turn; the owner approves them

## 2. Rules (engine)

- [ ] 2.1 Offers between any two players; tests for waiting players, a pause, an auction and a player who is out
- [ ] 2.2 Offers last one round; tests for doubles, a counter, running out and a player leaving
- [ ] 2.3 Agreed trades that happen as the turn ends; tests for rent before it, doubles, the turn timer, bankruptcy of the player on turn, the final turn, not enough cash, rent money and a trader who leaves
- [ ] 2.4 Reserved places, cards and cash; tests for a second offer, mortgage, building and bids
- [ ] 2.5 Saved games from before; test
- [ ] 2.6 Views; tests that no other device gets the contents or any cash
- [ ] 2.7 The random games test also trades between waiting players

## 3. Server

- [ ] 3.1 Messages, protocol version and the clock after trade scenes; tests for restarts and two accepts at once

## 4. Screens, copied from the samples

- [ ] 4.1 Trade tab: everyone listed, turns left, agreed trades and promised places; tests at 320 pixels
- [ ] 4.2 Notice while waiting, only a number on your own turn, one notice after it; tests with sound, vibration and reduce motion
- [ ] 4.3 TV scenes between turns, also for many trades and with motion off; tests
- [ ] 4.4 Help and the tour, with the line recorded again in both languages; tests

## 5. Wrap-up

- [ ] 5.1 Browser test with four phones: two waiting players trade during a third one's turn, and the TV shows it after the turn
- [ ] 5.2 Compare with the samples side by side, then `pnpm check` and `pnpm e2e` locally
