# Design

## Context

Rents and house costs live in one place, `packages/engine/src/content/manila.ts`. The engine, phones, TV, help and tutorial all read them from there. Nothing stores a house's cost in a saved game: only its level is stored.

## Goals / Non-Goals

**Goals:** bring the colours closer together with the fewest changed amounts; keep every screen right without editing text by hand.

**Non-Goals:** new rules, new screens, or a perfectly equal board.

## Decisions

**Change house costs first, rents only for Maroon.** House cost sets how quickly a colour pays back, and one number covers the whole colour. Maroon's houses already cost the lowest amount and its rents were simply too low, so its rents change. Alternatives tried in the simulation: Navy at ₱1,500 left Navy at 32%, and Sky at ₱1,000 pushed Sky down to 44%.

**Maroon gets Leaf's rents.** Tondo and Paco cost ₱600 against ₱800 for Pandacan and Baclaran, so they stay the cheaper pair to buy.

**Running games take the new amounts straight away.** Storing the old price with each house would need a new saved format for a one-time case. The cost is that a few houses sell for more or less than half of what was paid. Deploying between games avoids it.

**Protocol version goes from 11 to 12.** The page carries its own copy of the amounts. Without the bump, an old page could confirm "Build for ₱2,000" while the game charges ₱1,000.

## Risks / Trade-offs

- Simulated play differs from real play. The simulator stays in the repo, so amounts can be tested again after real games.
- The check that colours stay close together is a command run by a person, not a test in `pnpm check`: it needs thousands of games and would be slow and could fail by chance.

## Migration Plan

Deploy as usual. No saved data changes. To go back, restore the old amounts and raise the protocol version again.

## Open Questions

None.
