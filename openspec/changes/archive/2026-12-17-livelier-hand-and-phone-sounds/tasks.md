# Tasks

## 1. Samples

- [x] 1.1 Pictures of Hand (your turn, landed, after buying, waiting), a drawn card, Presinto and money received, at 390 and 320 pixels, and the three sounds to listen to; the owner approves them

## 2. Hand

- [x] 2.1 Only usable actions, with a steady place for the main button and no tap during a change; tests for every turn state, paused, owing rent and raising a fee
- [x] 2.2 Drawn dice and their calm version; tests for a roll, a refused roll and reduce motion
- [x] 2.3 Waiting view; tests
- [x] 2.4 Presinto look with tries and ways out; tests for tries 1 to 3, with and without a release card, and without cash for the fee

## 3. Moments

- [x] 3.1 Drawn card; tests for both decks, a card that sends the player to Presinto, a reload, and other phones
- [x] 3.2 Money received; tests for rent, several payments close together, and that no other phone shows it

## 4. Sound and staying awake

- [x] 4.1 Three sounds and the switch; tests for on, off, blocked, reconnecting and several events at once
- [x] 4.2 Keeping the screen awake; tests for allowed, refused, not supported and the game ending

## 5. Wrap-up

- [ ] 5.1 Try it on a real iPhone and an Android phone
- [x] 5.2 Compare each page with its sample side by side, show the owner, then `pnpm check` and `pnpm e2e` locally
