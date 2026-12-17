# Proposal

## Why

Four things on screen are not true today. They were found in the review of every page on 2026-12-16, and they confuse new players most.

## What Changes

**Who it is for.** Every player. No role gains or loses a permission.

- **While waiting,** the phone says "you can manage your properties". The game refuses building and mortgaging outside your turn. The line will say what is possible: look at your properties, and offer the player on turn a trade.
- **Going bankrupt,** the TV and the phone say "even after selling everything" even when the player still had places to mortgage. When a player chooses bankruptcy early, the words will say that.
- **The trade offer tip** can stay on the TV after the trade is done. It will leave when no offer is open.
- **Build** can be tapped on a place whose colour is not complete, and is refused only after confirming. The button will not be offered. The current spec already asks for this.

**Out of scope:** any new design, any rule, new voice recordings.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `turn-play`: what a waiting player is told.
- `game-end`: the words for a player who chooses bankruptcy.
- `game-tutorial`: a tip ends with its moment.

## Impact

`apps/web` (lib/explain, lib/format, phone Manage, board tips) and `packages/engine` (the going-out event says whether the player could still raise money). `PROTOCOL_VERSION` goes up by one.

## What can go wrong

- **Failures:** an older page is still open. The higher protocol version makes it reload once, as today.
- **A game saved before the update** has a player who is already out, without the new detail. The words fall back to "couldn't pay", without the part about selling everything.
- **Bad input and misuse:** no new action. The server works out the new detail itself.
- **Permissions:** unchanged.
- **Privacy:** "could still raise money" comes from places, houses and mortgages, which everyone can already see. No cash is shown.
- **Edge cases:** a tip is cut off in the middle of a word when the offer is answered fast. Its voice fades out in under a second.
