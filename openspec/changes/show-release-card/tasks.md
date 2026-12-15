# Tasks

## 0. Before starting

- [x] 0.1 PR 33 (new prices) is merged and this branch is updated from `main`

## 1. Rules engine and server

- [x] 1.1 Publish which release cards each player holds; tests after drawing, using, trading and going out, and that no cash or offer is in the public view
- [x] 1.2 Tests for an offer that asks for a release card: accepted, refused when not held, and closed when the card is used
- [x] 1.3 Protocol version up by one

## 2. Phones

- [x] 2.1 Gold key drawing, shared by every place that shows the card
- [x] 2.2 Pop-up when the card is drawn or received from a bankrupt player; tests for another card, another player's phone, a reload and closing it
- [x] 2.3 Yellow card on Hand in place of "Cards you hold"; tests for one, two and none, and the roll button staying visible on a small phone
- [x] 2.4 Release card rows on both sides of the trade form, and the logo on the offer and trade result cards; tests including a card that is gone before sending

## 3. TV, help and tutorial

- [x] 3.1 Badge on the player cards; tests for one, two, none and after a trade
- [x] 3.2 The gold key in the trade animation and in the Presinto help topic
- [x] 3.3 Check every tutorial step and line about the release card against the new screens

## 4. Finish

- [x] 4.1 Browser test: draw the card, see the pop-up, the card on Hand and the badge on the TV, then trade it by asking for it; badge fits with 8 players at 1080p and 720p
- [x] 4.2 Compare every screen side by side with the approved samples, and show the owner
- [x] 4.3 Update `docs/CONTENT-ORIGINALITY.md`
- [x] 4.4 `pnpm check` and `pnpm e2e` pass
