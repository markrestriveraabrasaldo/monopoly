# Proposal

## Why

A player who gets a release card hardly notices it. On the phone it is one line of text below all their properties, so many only find out when they are in Presinto. In a trade, a player can give their release card but cannot ask for someone else's, and nobody can see who has one. The owner asked for a clear display on the phone and in trades, looked at samples, and approved the four ideas below with the gold key logo.

## What Changes

1. **When you get it:** a pop-up on your phone says "You got a release card!", what it does, that it works once and that you can trade it.
2. **While you have it:** a yellow card near the top of the Hand screen, until you use or trade it. It replaces "Cards you hold" at the bottom.
3. **In a trade:** the card has its own row with the logo. You can now also ask for the other player's card.
4. **On the TV:** a small badge on the player's card shows who has one. **This changes a rule:** who holds a release card becomes public. Today only the holder's phone shows it, although the TV already announces the card when it is drawn.

The logo is a gold key on a round green and gold seal, drawn for this game.

## Who it is for

Every player. The holder sees what they have, and the others see who to trade with. No role gains or loses a permission.

## Out of scope

- What the card does, how many there are (2), the ₱500 fee and the card texts.
- Cash and the contents of offers stay private.
- New tutorial voice lines. The current lines about the release card stay true.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `state-visibility`: who holds a release card is public.
- `trading`: asking for the other player's release card.
- `phone-presentation`: the pop-up, the card on Hand and the rows in a trade.
- `board-presentation`: the badge on the TV.

## Impact

- `packages/engine`: the public view, and the protocol version.
- `apps/web`: Hand, Trade, the cards after a trade, the TV's player cards, the drawings, the help topic about Presinto and the tutorial's example game.
- Built after PR 33 (new prices), which also raises the protocol version.

## What can go wrong

- **Privacy.** Only which release cards a player holds becomes public. Cash and offers stay on their owner's phone, and the test that checks this is extended. The owner approved showing it.
- **The pop-up hides something urgent.** It can appear while a player must roll again or their timer is running. It closes with one tap, never pauses the game and never stands in the way of "Rent to pay" or an offer notice afterwards.
- **The phone is offline or reloads when the card is drawn.** The pop-up may be missed. The yellow card on Hand is still there, and an old pop-up does not come back after a reload.
- **The card leaves during a trade.** The other player uses or trades the card while you fill in the form. The row disappears, and an open offer for it closes with the reason, as today.
- **Asking for a card someone does not hold.** The form does not offer it, and the server refuses it.
- **Trading away the card while detained.** This is allowed today and stays allowed. The player can still pay or roll.
- **One player holds both cards.** Every place says "2 release cards", and each can be traded on its own.
- **Little room on the TV.** With 5 to 8 players the badge is the logo alone. Tests check that it fits at 1080p and 720p.
- **An old page is still open.** The protocol version goes up, so it is told to refresh.
- **Looking like another game.** The name, logo, colours and words are our own. The originality checklist is checked again.
