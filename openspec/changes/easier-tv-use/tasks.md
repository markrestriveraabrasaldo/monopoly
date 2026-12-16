# Tasks

## 1. Try and show

- [ ] 1.1 A test page for the owner's LG TV, served from the laptop: does the screen saver stay away, and which remote buttons arrive
- [ ] 1.2 Pictures of the QR page with its new button, both questions, the ring and the card about saving the page; the owner approves them

## 2. Cancel from the QR page

- [ ] 2.1 `cancelLobby` in the room; tests for a lobby, a rematch lobby, a started game, a phone and a forged message
- [ ] 2.2 The button, the question and what the phones say; tests for nobody seated, players seated and no connection

## 3. Remote

- [ ] 3.1 Moving with arrows, OK and Back; tests on every board screen, inside dialogs and past the playlist
- [ ] 3.2 Motion as three buttons and the ring; tests

## 4. Keep awake and easy opening

- [ ] 4.1 Screen lock, and the clip on LG if 1.1 passed; tests for refused, never answered, playlist on and 20 quiet minutes
- [ ] 4.2 The short address and the card about saving the page; tests. Putting the address online waits for the owner's go-ahead

## 5. Wrap-up

- [ ] 5.1 Measure against the limits in the design and report the numbers
- [ ] 5.2 Compare with the samples, try it on the LG TV, then `pnpm check` and `pnpm e2e` locally
