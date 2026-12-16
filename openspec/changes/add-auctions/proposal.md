# Proposal

## Why

In the classic game, a place nobody buys is auctioned. Ours stays unowned, so places sit empty, colours take longer to complete, and other players have nothing to do during someone's choice. The owner asked on 2026-12-16 to add auctions.

## What Changes

**Who it is for.** Every player in a running game. The host gets one new lobby setting.

- **When:** a player doesn't buy the place they landed on, by choice or because the turn timer ran out. Also when a player goes bankrupt to the bank: their places are auctioned one after another.
- **Who can bid:** every player still in the game, including the one who said no. A player who owes money can't bid.
- **How:** bids start at ₱100. Buttons raise the highest bid by ₱100, ₱500 or ₱1,000. Bids can't go above the player's own cash.
- **The clock:** 15 seconds to start. Each bid leaves at least 8 seconds. An auction never lasts more than 90 seconds. It ends early when everyone else has passed.
- **The winner pays the bank** and owns the place at once. If nobody bids, the place stays unowned.
- **The turn waits.** The turn timer stops during an auction. The player on turn then carries on, and rolls again after doubles.
- **Host setting:** "Auction places nobody buys", on at first, off if the host prefers the simpler game.
- **On screen:** the TV shows the place, the highest bid, who holds it and the time left. Phones show the same with bid buttons, their own cash, and "I'm out".
- **Help** gets a tenth topic, Auction.

### Decisions made for the owner to check

| Question | Chosen | Why |
| --- | --- | --- |
| On or off at first? | On | It is the classic rule |
| Lowest bid | ₱100 | Any player can take part |
| Trades, building and mortgages during an auction? | No | One thing at a time, and cash can't change under a bid |
| A player who left or was removed | No auction, the places become unowned as today | Nobody should wait because someone left |
| Many places at once after a bankruptcy | One after another, and the host can skip the rest | It could take long |

**Samples first.** The owner approves pictures of the TV and the phone, and a short moving sample, before building.

**Out of scope:** auctions a player starts for their own place, auctions of houses, raising money in the middle of an auction, hidden bids, and changing any price or rent.

## Capabilities

### New Capabilities
- `auctions`: when an auction starts, bidding, its clock, how it ends and what everyone sees.

### Modified Capabilities
- `turn-play`: not buying leads to an auction, and the turn timer waits for it.
- `game-end`: places of a player who is bankrupt to the bank are auctioned.
- `game-room`: the host's setting, also kept for a rematch.
- `in-game-help`: a tenth topic.

## Impact

`packages/engine` (state, rules, views, saved games), `apps/server` (messages, alarms), `apps/web` (board, phones, help, sounds), and the simulator, which must learn to bid. `PROTOCOL_VERSION` goes up by one. The help topic needs one new recorded line in Taglish and one in English, about 400 characters in all.

## What can go wrong

**Failures**
- *The server restarts during an auction.* The auction is saved after every bid and carries on with the time it had.
- *A bidder's phone disconnects.* Their highest bid stands and they can win. They can bid again after reconnecting.
- *Every phone disconnects.* The clock runs out, and the highest bidder wins or the place stays unowned.
- *The TV disconnects.* Phones show everything needed to carry on.

**Bad input**
- A bid that is too low, above the player's cash, not whole, or for an auction that is over is refused with a plain reason. Nothing changes.

**Two things at once**
- *Two players tap +₱100 together.* Each tap carries the amount shown. The first is taken, and the other is refused with "Ben already bid that", so nobody bids more than they meant to.
- *A bid arrives as the time ends.* The server's clock decides.

**Misuse**
- *Raising again and again to waste time.* The 90-second limit ends it.
- *Saying no on purpose to get a place for less.* Allowed. Everyone else can bid, as in the classic game.
- *Two friends agree not to bid.* Accepted among friends in one room.

**Permissions**
- Only players in the game can bid, only for themselves. The TV, guests without a seat and players who are out can't. Only the host can change the setting, in the lobby, or skip the remaining auctions of a bankruptcy.

**Privacy**
- A bid is public, so the room learns that the player has at least that much. This is part of the rule and is accepted. A refusal because of cash goes only to that phone, and neither the TV nor other phones are told who can't afford a bid.

**Edge cases**
- Two players, one owing money: the other can win for ₱100. Accepted.
- The highest bidder leaves: their bid is gone and bidding starts again at ₱100 with 15 seconds.
- The game clock ends during an auction: the auction finishes first, then the game ends as it would after that turn.
- The host pauses: the auction clock stops.
- A bankruptcy that ends the game: no auction.
- A game already running during the update: it carries on without auctions.
- *Balance.* Places may sell for less than their price, and colours complete sooner. The simulator checks this before release, and the host can turn auctions off.
