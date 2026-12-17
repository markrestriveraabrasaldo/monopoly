# Proposal

## Why

New players spend their whole turn rolling, buying and building, so they ignore trading. Today the turn clock keeps running during a trade, two waiting players can't trade with each other, and every offer closes when the turn ends. Waiting players have free time that they can't use. The owner raised this on 2026-12-17.

## What Changes

**Who it is for.** Every player in a running game, above all those waiting for their turn.

- **Any two players can trade at any time**, except in a pause or an auction.
- **Offers stay open for one full round**, not one turn.
- **A trade between two waiting players happens when the current turn ends.** They agree now. The places and cash change hands after the turn, in a full trade scene on the TV that nobody misses.
- **A trade with the player on turn still happens at once**, because they may need the cash for rent or the place to build.
- **Pending offers are easy to notice while waiting**, with how many there are and from whom.
- **On your own turn there is only a number on the Trade tab.** No notice, sound or vibration. Offers that came in are announced when the turn ends.

### The owner's decisions (2026-12-17)

| Question | Decision |
| --- | --- |
| When is a trade shown? | After the current player's turn, not as a brief message in the middle of it |
| Extra time for the player on turn? | No. There is a whole round to trade in |
| A hint that suggests a trade? | No. Say that offers are pending instead |
| Notices on your own turn? | Don't fill the screen |
| Rent | Goes to the owner at the moment someone lands |
| Auctions | No trade finishes during one |
| Building | Only on your own turn |
| Limits against unfair or repeated offers | None. It is up to the players |

### Decisions made for the owner to check

| Question | Chosen | Why |
| --- | --- | --- |
| Do waiting players' trades happen after the turn, or at once and only shown later? | After the turn | Otherwise the TV shows the wrong owner, and someone pays rent to a player who doesn't seem to own the place |
| Trades with the player on turn | At once, with the same full scene | They may need it to pay rent or build |
| Can an agreed trade be taken back? | No | Both players confirmed it |
| Doubles | The trade waits until the whole turn is over | One moment for trades |

**Samples first.** The owner approves pictures before building.

**Out of scope:** extra turn time, suggested trades, limits on repeated or one-sided offers, trades between three players, and promises about future rent.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `trading`: who may trade and when, how long offers stay open, and agreed trades.
- `phone-presentation`: the offer notice while waiting and on your own turn.
- `game-animation`: agreed trades are shown between turns.
- `turn-play`: what a waiting player is told, and the pause before the next turn.
- `auctions`: promised cash can't be bid.
- `board-presentation`: the line between turns names only places nobody owns, and vehicles stand on top of their place again. These change rules added by `livelier-tv-board`, so that change is archived first.
- `in-game-help` and `game-tutorial`: the trading rules they explain.

## Impact

`packages/engine` (state, rules, views, saved games), `apps/server` (messages), `apps/web` (Trade, notices, TV, help, tutorial) and the simulator. `PROTOCOL_VERSION` goes up by one. One tutorial line must be recorded again in Taglish and English, about 320 characters in all. It is built on top of pull request 51.

## What can go wrong

**Failures**
- *The server restarts with a trade agreed.* It is saved with the game and happens when the turn ends.
- *A trader's phone disconnects after agreeing.* The trade still happens.
- *The TV disconnects.* The trade still happens, and phones say so.

**Bad input**
- Accepting an offer that is closed, already agreed, or not yours is refused and nothing changes.

**Two things at once**
- *The same place is promised twice.* The first agreement wins. Other offers with that place close and say why.
- *A trader can no longer pay when the turn ends*, for example after a card. Nothing changes hands, and both traders are told only that it could not go through.
- *A trader goes out of the game before the turn ends.* The agreed trade is cancelled.

**Misuse**
- *Many offers to disturb the player on turn.* They see only a number. One open offer per pair stays the rule.
- *Hiding cash before rent by trading.* The existing rule about rent money still applies, and is checked again when the trade happens.

**Permissions**
- Only the two traders can see, answer or withdraw an offer. The TV and other players can't.

**Privacy**
- Until it happens, other devices learn only that two players have agreed, not what is in it. Cash amounts are never shown to anyone else.

**Edge cases**
- *Two players left:* one of them is always on turn, so trades happen at once, as today.
- *The last turn of the game:* agreed trades happen first, then the winner is worked out.
- *Many agreed trades in one turn:* up to three each get a scene. With more, the first two do and the rest share one list, so the next player doesn't wait long.
