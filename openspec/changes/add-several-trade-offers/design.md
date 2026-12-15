# Design

## Context

`GameState.offer` holds one `TradeOffer | null`. `offer`, `acceptOffer`, `declineOffer`, `counterOffer` and `withdrawOffer` act on it without naming it. The public view has `openOffer {from, to}`; the private view has `offer` for its two parties. The turn's end cancels it.

## Goals / Non-Goals

**Goals:** several offers to the player on turn; a safe choice between them; no new way to learn another player's cash or the contents of an offer.

**Non-Goals:** trades without the player on turn, auctions, timer changes.

## Decisions

### A list, at most one per pair
`offers: TradeOffer[]` replaces `offer`. Sending is refused with `offer_open` only if these two players already have an open offer, in either direction. Because one of them is always the player on turn, there are never more than 7. Alternative considered: only offers *to* the player on turn may overlap. Rejected, because it is a second rule to explain and gives Ana less to do on their own turn.

### Every answer names its offer
`acceptOffer`, `declineOffer`, `counterOffer` and `withdrawOffer` carry `offer: number`. An unknown or closed number is refused with `no_offer`, and the wrong player with `not_party`. `PROTOCOL_VERSION` goes up by one, so old pages reload.

### Closing offers that can no longer happen
After every action, the engine drops each open offer where a listed place or card has changed owner, its colour now has a building, or a listed place's mortgage changed since the offer was made. To know that, an offer stores which of its places were mortgaged when it was sent. Cash is never checked here: closing for cash would tell the sender that the other player is below that amount. Cash, the mortgage fee and rent money are still checked when it is accepted, with the message used today.

### The reason stays private
The public `offerClosed` event gets the outcome `closed` with no reason, and the history line is "The offer between Bob and Ana was closed". The reason goes in the private view of the two players as `closedOffers`: who it was with, what happened (declined, withdrawn, turn ended, place gone, place mortgaged, house built, could not go through) and the place. It is cleared at the end of the next turn, or when the same two players open a new offer, so "the turn ended" can still be read after it happens.

### Phones
- **Trade tab:** "Offers for you" first, then "Offers you sent", then closed ones, then buttons for players with no open offer. The tab shows the number waiting.
- If the receiver does not have the cash an offer asks for, their own phone says so on that offer and Accept is off. Only they see it.
- **Hand:** the usual next step, then a line with the number of offers and that they close at End turn.
- A counter opens the form already filled in, as today. If the offer closes while the form is open, the form stays and says it is now a new offer.

### Board
Up to three names: "Bob and Carla are trading with Ana". More than three: "5 players are trading with Ana".

### Saved games
`upgradeState` turns a saved `offer` into a list of one, with its mortgaged places read from the board at that moment.

## Risks / Trade-offs

- More to read inside one turn. The list is short, newest last, so nothing moves under a finger while tapping.
- A repeated sender can be a nuisance. If it bothers players, a limit per turn can be added later.
- Other items in "What can go wrong" are handled by the decisions above; each has a scenario in the specs.

## Migration Plan

Ship web and server together, as always. A room saved before the update opens with its offer kept. Rolling back during a game with several open offers loses those offers only, not the game.
