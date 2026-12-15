# Tasks

## 1. Engine

- [ ] 1.1 Split `rentFor` into a public `rentQuote(properties, square)` plus the dice; verify a test over every property and level that the quote equals what `rentFor` charges, including full sets, stations, utilities and mortgaged
- [ ] 1.2 Keep rent debts open until a new `payDebt` action, leaving every other debt automatic; verify tests for enough raised, paying, paying short, paying with no debt, a repeated pay, doubles after paying, tax still automatic, and affordable rent unchanged
- [ ] 1.3 Pay a covered rent debt on timeout and host skip without selling more; verify tests for both
- [ ] 1.4 Refuse bankruptcy while holding enough (`can_pay`) and fail a trade that would leave the player short; verify tests for both sides of the trade, the mortgage fee, and that the other player's message reveals no cash

## 2. Server

- [ ] 2.1 Add the `point` and `pointed` messages with every check and the 2-second gap, and raise `PROTOCOL_VERSION`; verify server tests for a token, a property, wrong turn, paused, ended, out player, the board, a bad square, too fast, and that nothing is saved or added to the history
- [ ] 2.2 Verify a server test that no message to the board or another phone changes when the owing player has enough, apart from the public sale

## 3. Board

- [ ] 3.1 Show the rent on owned squares from `rentQuote` and the animated view; verify component tests per kind and state, and extend the 1080p and 720p browser test to the longest name with the highest rent
- [ ] 3.2 Draw pings per motion level with label and sound setting; verify tests for token, property, replacing a ping, Simple, Off and removal after 3 seconds
- [ ] 3.3 Keep the board's debt line and nudge free of "has enough"; verify a test of their words

## 4. Phones

- [ ] 4.1 Build the Rent to pay panel with Pay rent on Hand and Properties, and amounts on the Sell and Mortgage buttons; verify tests for short, enough, nothing left to sell, reconnecting and a non-rent debt
- [ ] 4.2 Build the property card and the All properties list; verify tests for a district, station, utility, unowned, someone else's and mortgaged property, and a 320-pixel browser test
- [ ] 4.3 Add Find my token and Show on board; verify tests for my turn, not my turn with the reason, and that opening a card sends nothing
- [ ] 4.4 Update the "what you can do now" and history words for paying rent; verify a test per message

## 5. Wrap-up

- [ ] 5.1 Show the owner samples of the square with rent, the panel, the card and the ping before finishing the look, and match what is accepted
- [ ] 5.2 Browser test: a player short on rent raises it, sees the gap shrink, pays, and plays on; another pings a property
- [ ] 5.3 Check the tutorial script's money and phone chapters against the new behaviour and list any line that must change
- [ ] 5.4 Run `pnpm check` and `pnpm e2e` locally and record the real output in the PR; never against the preview or live sites
