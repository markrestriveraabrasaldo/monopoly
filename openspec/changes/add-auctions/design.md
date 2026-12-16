# Design

## Context

Declining today clears `pendingBuy`. Deadlines are run by one alarm per room. Cash is private, and public state goes to every device.

## Goals / Non-Goals

**Goals:** everyone takes part, it is over quickly, and a new player understands it from the screen alone.

**Non-Goals:** an auction house between players.

## Decisions

- **State:** `auction: { square, queue, high: { seat, amount } | null, passed, endsIn, totalLeft } | null`. All of it is public, and it holds no player's cash.
- **One thing at a time.** While an auction runs, the engine refuses every game action except bid, pass, pause, leave and the host's skip. Cash can't drop under a bid, so the winner can always pay, and no bid has to be held back.
- **Bids name the total, not the raise.** A late tap can't raise by more than the player saw. It must be at least ₱100 above the highest bid.
- **Open offers stay open** and can be answered after the auction. If the auction changes something in them, the existing rules close them.
- **The clock** joins the turn timer and game clock in the same alarm, and ignores outages like they do.
- **The timer running out on a purchase** starts the auction first and ends the turn after it. Otherwise slow players would stop auctions from happening.
- **Alternatives left out:** sealed bids are quicker but hard to follow on a TV. Taking turns to bid is slower with 8 players. A lowest bid of half the price would leave places unsold late in the game.

## What can go wrong, handled

Each item is a scenario in `auctions`. Old saves have no setting, which is read as off. The setting is in the rematch's carried settings.

## Migration

New fields are optional in saved games. Going back: a running auction in an older version would be unknown, so turn the setting off for new games first and deploy between games.

## Risks

- Games may get longer or more one-sided. The simulator compares length, bankruptcies and colour strength with auctions on and off, and the owner sees the numbers before release.
