# Tasks

## 1. Rules (engine)

- [x] 1.1 Replace `offer` with `offers`, one per pair, and upgrade saved games; tests for two offers at once, a second one between the same pair in both directions, and an old saved game
- [x] 1.2 Answers name the offer; tests for accept, decline, counter and withdraw with others open, the wrong player, and a closed or unknown number
- [x] 1.3 Close offers that can no longer happen, with the private reason; tests for a place or card traded away, a mortgage made or lifted, a building, an unrelated offer, and cash dropping
- [x] 1.4 Turn end, timer, leaving and going out; tests that doubles keep offers open and that only the leaver's offers close
- [x] 1.5 Views: `openOffers` in public, `offers` and `closedOffers` in private; tests that no third phone or board gets contents or reasons

## 2. Server

- [x] 2.1 Message schema with the offer number and a higher `PROTOCOL_VERSION`; tests for missing, negative and fractional numbers, and for three phones in one room

## 3. Phones and board, copied from `samples/`

- [x] 3.1 Trade tab with the list, the number on the tab, closed offers and who can be traded with; tests for each state
- [x] 3.2 The offer notice on every tab but Trade, with its buzz, and Hand keeping its next step; tests for one and several offers, a counter, reconnecting without a buzz, no vibration support, reduce motion, and taps ignored while it drops in
- [x] 3.6 The turn sign; tests that it shows once when the turn starts on any tab, not on reconnect or on an extra roll, and that it does not block taps
- [x] 3.3 The completed-trade card uses the offer that was accepted; test with two offers from different players
- [x] 3.4 Board line for one, three and more than three traders; tests
- [x] 3.5 Trade topic in Paano 'to?; tests that both languages say it and that the recorded lines did not change

## 4. Wrap-up

- [x] 4.1 Browser test with four phones: two offers, one countered, one accepted, one closed with its reason, and the board never showing contents
- [x] 4.2 Compare each screen with its sample, show the owner, then `pnpm check` and `pnpm e2e` locally
