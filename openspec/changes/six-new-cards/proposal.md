# Proposal

## Why

The owner compared our two decks with other property-trading games and found kinds of card we do not have: everyone pays you, you pay everyone, and a train or utility that costs more than usual. The samples (section 49 of the samples page) were accepted on 2026-12-17. The samples also showed that on small TVs and small phones some words and amounts of the cards we already have are cut.

## What changes

Seven cards join the decks, all in our own words:

- Tsismis: a birthday (collect ₱500 from each player).
- Suerte: a karaoke bet (pay ₱500 to each player); a brownout (go to the nearest utility, and if it is owned pay 100 times the dice just rolled); a crowded train, twice (go to the nearest train, and if it is owned pay double rent); the PNR to Tutuban; a house viewing in Forbes Park.

On the screens:

- The board says who gets or pays what, with coins to or from every player, and labels the amount "Double rent" or "100 × dice".
- A card and the place it leads to fit together on every TV, from 960x540 to 4K.
- A drawn card on the phone grows with its words, so none are cut.
- The phone of the player who drew a card no longer also pops up "You paid rent" on Hand: the card already says it. Other tabs still get the pop-up.

## Who it is for

Every player. The player who draws is affected, and for two cards so is everyone else in the game.

## Out of scope

Changing or removing the cards we have, a second dice roll for the brownout, choosing the amounts in Settings, and new sounds.

## What can go wrong

- **Someone cannot pay for the birthday:** they owe the ₱500 to the birthday player and settle it like any debt, on or off their turn. The others pay at once and the game goes on.
- **The player cannot pay for the bet:** they owe the whole amount. When they have it, everyone gets their share at once. If they go bankrupt, it counts as owing the bank.
- **Someone already owes money:** debts wait in line and are paid one at a time. None is lost or merged into another.
- **The player who is owed leaves or goes bankrupt:** the debt goes to the player who took over their things, or is called off when nobody did. A player who was owed a share of a bet and left gets nothing, and the debt gets smaller.
- **Secret cash:** nobody's cash is shown. A debt shows that a player has less than ₱500, as a rent debt already does.
- **Misuse:** no new action exists. The server draws the card and moves the money; a client cannot name a card, an amount or a player.
- **Games already running:** they keep the decks they were dealt. New games get the new cards. Going back to an older version would break a game that has the new cards; those games would have to be started again.
- **Connection lost:** a player who is offline pays or owes in the same way and sees it when they are back.
- **Time limit:** a game that ends with an unpaid debt counts cash and property as today.
