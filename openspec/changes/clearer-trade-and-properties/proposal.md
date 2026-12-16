# Proposal

## Why

Trade and Properties are where the game is won, and they are the plainest pages: checkboxes and rows of buttons with no colours, pictures or prices. New players can't see what completes a colour or why a button is grey.

## What Changes

**Who it is for.** Every player. No role gains or loses a permission.

- **Properties** shows the drawn property cards, grouped by colour, with "You have 2 of 3" for each colour. Tapping a card opens its actions.
- **Every button that can't be used says why,** for example "Sell the houses in this colour first" or "Only on your turn".
- **The same words everywhere:** "1 house", never "level 1".
- **Trade** uses small property cards for both sides, with their colour, price and a mortgaged mark. Places that can't be traded are shown greyed with the reason instead of missing.
- **Cash** has quick amounts and says how much you have.
- **A summary before sending** says what you give and get, and what it means: "This completes Mango for you" or "This completes Leaf for Dan".
- **A small moment** when you build, mortgage, or send an offer.

**Samples first.** The owner approves pictures of each page before it is built.

**Out of scope:** any change to what may be built, mortgaged or traded, advice on whether a trade is good, and showing another player's cash.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `phone-presentation`: the Properties page, reasons on buttons, small moments.
- `trading`: how an offer is put together and checked before it is sent.

## Impact

`apps/web` only (phone Manage and Trade, shared property card). No engine, server or saved data change.

## What can go wrong

- **Failures:** the connection drops while an offer is being written. The draft stays on the phone and can be sent after reconnecting.
- **The game changes while an offer is being written** (a place is sold or mortgaged). The card updates at once, and a place that can't be traded any more leaves the draft with a note.
- **Bad input:** cash above what you have, below zero or not whole. Send offer says why it can't be used. The server still checks everything itself.
- **Misuse:** none new. Offers keep their limits.
- **Permissions:** unchanged.
- **Privacy:** "completes a colour" uses owners, which are public. Asking for more cash than the other player has is refused without saying how much they have, as today.
- **Edge cases:** 28 places on a 320 pixel phone scroll inside the page. A player with nothing sees one plain line.
