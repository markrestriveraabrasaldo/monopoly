# Proposal

## Why

The tutorial was written before auctions, passing the host, phone sounds and the new help button. New players would meet them without having heard of them. The owner asked for the tutorial to cover the major additions, including the settings.

## What Changes

**Who it is for.** New players, and the host who plays the tutorial for them. No role gains or loses a permission.

- **Auctions:** two new lines in Properties and rent: what an auction is, shown on the TV, and how to bid, shown on the example phone.
- **Options:** the line now also says the host can be passed on. A new line shows the help button and the phone's own sounds.
- **Game settings:** a new line before the last one shows the lobby's settings, auctions included.
- The Auction help topic plays the same two lines, so nothing is recorded twice.

**Out of scope:** new first-time tips, and signs that already explain themselves on the TV.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `game-tutorial`: what the tour covers.

## Impact

The tour's words, example game and recordings (`apps/web`), and the number of lines in each chapter (`packages/engine`). Ten recordings, made once.

## What can go wrong

- **Failures:** a recording that cannot load shows its caption, as today.
- **Bad input:** a step that does not exist is refused, as today. A tour left paused by an older version goes back to its chapter's first line if its step is gone.
- **Permissions and misuse:** only the host controls the tour, as today.
- **Privacy:** the example game has made-up players and amounts only.
- **Edge cases:** the host turned auctions off. The tour still explains them, and says they are a choice. The tour is in Taglish: the example phone's help button is too.
