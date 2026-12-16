# Design

## Context

`Session.tsx` holds Options. `HelpTopics` opens as a page inside it.

## Decisions

- **Help can be opened from any tab at a given topic,** and Back returns to that tab with everything as it was, including a trade being written.
- **Starting language:** the player's own choice, then the host's, then English. This changes the last step from Taglish, so it is the owner's call in the review.
- **Bankruptcy stays in Options too,** for a player who wants to stop early.

## What can go wrong, handled

The questions before ending a game or going bankrupt are the existing ones.

## Risks

Players who liked Taglish by default switch once, and the phone remembers it.
