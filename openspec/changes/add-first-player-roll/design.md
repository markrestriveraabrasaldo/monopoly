## Decisions
- `rollForOrder(players, random)` in the engine rolls with the same `rollDice` as turns, groups by total, and settles tied groups recursively (max 5 rounds). The rolls are stored in `state.openingRolls` and sent in the `started` event and the public view.
- The board shows the "Who goes first" sign in the empty slot of the centre stage while `beforeFirstRoll` holds (first player, not rolled, everyone on the start square).
- Sign edges: the SVG displacement filter is removed because displaced edges are not anti-aliased and look pixelated when scaled up; uneven border radii keep the hand-cut feel.
- Full screen uses the Fullscreen API on the document element; the button hides when the API is missing.
- Selects use `appearance: none` with an inline SVG chevron positioned at the right, centred vertically.
