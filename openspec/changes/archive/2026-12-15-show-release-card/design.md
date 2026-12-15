# Design

## Context

The engine already keeps each player's release cards, lets an offer include them on both sides, and closes an offer when a card in it is gone. Only the holder's phone is told about them, and the trade form shows them only under "You give".

## Goals / Non-Goals

**Goals:** nobody misses that they hold a card, and everybody can trade for it.

**Non-Goals:** other kinds of cards to keep, or new rules for the card.

## Decisions

**Publish the card ids for each player, not only a count.** An offer names cards by id, so the form needs the ids to ask for one. An id tells nothing new, because the TV already shows the card when it is drawn. A count with the server choosing the card was considered, but it would need a second way to write an offer.

**The pop-up comes from the draw event, not from comparing hands.** It shows when this phone's own player draws a release card, or receives one from a bankrupt player, in a fresh update. A reload or a reconnect brings no event, so it never repeats. After a trade the existing "Kasunduan!" card already covers the screen, so the release card appears there with its logo and what it does, and there is no second pop-up.

**One drawing and one name everywhere.** The gold key is one drawing used by the phone, the TV, the trade animation and help. The words are always "Release card", with "Gets you out of Presinto free, once."

**The yellow card is information, not a button.** "Use release card" stays with the other choices in Presinto, where it can be used. A card that looks tappable but does nothing elsewhere would confuse new players.

## Risks / Trade-offs

- The Hand screen gets longer by one row while a card is held. The roll button must stay visible without scrolling on a 375 by 667 phone; this is tested.
- For each risk in the proposal's "What can go wrong", the spec has a scenario or the tasks have a test. Trading the card away while detained is accepted as it is today.

## Migration Plan

Deploy as usual. Saved games already store who holds the cards, so nothing is moved over. To go back, deploy the older version with the protocol version raised again.

## Open Questions

None.
