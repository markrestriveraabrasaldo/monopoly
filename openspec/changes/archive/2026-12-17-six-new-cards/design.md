# Design

## Context

A player has at most one debt, owed to the bank or to one player, and only the bank could be owed off a player's turn. The birthday breaks both assumptions.

## Decisions

- **Effects:** `fromEach`, `toEach`, `nearestUtility` (with `times`) and `double` on `nearestTransit`. The two "go there" cards use the existing `moveTo`.
- **Brownout uses the dice just rolled,** as utility rent does. No extra step for the player.
- **Special rent is rent.** It goes through the same path as normal rent, so own, mortgaged and unowned places behave as usual. The event carries `double` or `times` so the screens can say why it is more.
- **A queue of debts.** `Player.alsoOwes` holds debts behind the current one. A new debt goes to the back; paying one brings the next forward and pays it if the cash is there. It is optional, so saved games need no change. The old special case that added a fee to a bank debt stays only for debts to the bank that are not shared.
- **A shared debt** (the bet) has the bank as creditor plus `shares`, the players who get an equal part. Bankruptcy then follows the rule for the bank, which needs no new splitting of property.
- **When the creditor goes out,** every debt to them, waiting ones too, is moved to whoever inherited from them or dropped; their share in a bet is taken off.
- **One event for everyone.** `fromEach` and `toEach` name the players who really paid or got money, so coins, history and pop-ups come from one place. A bet paid later sends the same `toEach`.
- **Screens:** the accepted sample's styles are copied as they are.

## Risks

Each item in "What can go wrong" is handled by the decisions above. Accepted: games in progress keep their old decks, and going back to an older version needs new games.
