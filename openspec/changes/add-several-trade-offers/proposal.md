# Proposal

## Why

Only one trade offer can be open in the whole game. On Ana's turn, if Bob sends an offer first, Carla's phone says "Another trade is open. Wait for it to finish." Ana has to answer Bob without knowing what Carla would give. The owner asked on 2026-12-15 that everyone can offer to the player on turn, and that player chooses.

## What Changes

**Who it is for.** Every player in a running game. No new roles. Trading still always includes the player whose turn it is.

- **One open offer per pair.** On Ana's turn, every other player can have one open offer with Ana at the same time: up to 7 in a full game. Ana can also send offers, one to each player.
- **Ana chooses.** Ana's Trade tab lists every offer, each with its own Accept, Decline and Counter. Accepting still asks to confirm.
- **A counter-offer changes only that one.** The other offers stay open.
- **Offers that can no longer happen close by themselves.** If a place in an offer is traded away, mortgaged, released from its mortgage, or gets a house in its colour, the offer closes at once. Its two players are told why on their own phones, for example "Ana no longer has Pasay."
- **The turn still ends everything.** Unanswered offers close when the turn ends. Ana's phone says so beside End turn while offers are waiting. Extra rolls from doubles are the same turn, so offers stay open.
- **The board** says who is trading with Ana, never what is offered.
- **Help:** step 2 on the Trade page of Paano 'to? changes from "Isang offer lang muna" to "Isang offer bawat player". The recorded tutorial and help lines stay true, so nothing is recorded again.

**Out of scope:** trades between two players who are both waiting, trades among three players, auctions, pausing the turn timer while offers are read, and a limit on how often a declined player may offer again.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `trading`: one open offer per pair instead of one in the room; answers name the offer; offers close when they can no longer happen; the closing reason is private.
- `turn-play`: the hint on the phone of the player on turn keeps saying what to do next while offers are waiting.

## Impact

`packages/engine` (trading, views, saved games), `apps/server` (message schema), `apps/web` (Trade tab, Hand hint, board line, Trade help topic). `PROTOCOL_VERSION` goes up by one. Archive `add-voice-tutorial` and `add-help-topics` before this one, because the Trade help topic comes from them.

## What can go wrong

**Failures**
- *A phone disconnects with offers open.* Offers are saved with the game and shown again on reconnect. The turn's end still closes them.
- *An update arrives during a game saved with the old single offer.* That offer is carried over as the only one in the list.

**Bad input**
- An answer names an offer that does not exist or is already closed: refused, with "That offer is already closed." Nothing changes hands.

**Two things at once**
- *Ana taps Accept on Bob's offer just as Bob withdraws it or it is replaced.* Every answer carries the offer's own number, so an old tap can never accept a different offer.
- *Two offers include the same place and both are accepted.* The first one the server receives goes through. The other has already closed, so the second answer is refused.
- *A place is mortgaged after it was offered.* Today the receiver would get a mortgaged place and pay a fee they never saw. The offer now closes instead.

**Misuse**
- *A player keeps sending offers after being declined.* They can have only one open at a time, offers never cover another tab, and they all close at the end of the turn. Accepted as a small risk among friends in one room.
- *Ana offers the same place to three people.* Allowed. The first to accept gets it, and the others are told why theirs closed.
- *Reading many offers uses up the turn.* The turn timer keeps running, as today, so nobody can hold up the game.

**Permissions**
- Only the receiver can accept, decline or counter, and only the sender can withdraw. Two waiting players still cannot trade with each other.

**Privacy**
- Each phone gets only the offers it is part of. Everyone may know who has an open offer, as today, but not what is in it.
- The reason an offer closed could give away its contents, so only its two players get the reason.
- *An offer closing could show that someone is short of cash.* An offer never closes because of cash. If cash is missing when it is accepted, it fails with the same plain message as today.

**Edge cases**
- Two players: works as today. Eight players: seven offers scroll in the list, and the board says how many instead of naming everyone.
- A player who leaves or goes bankrupt: only their offers close.
