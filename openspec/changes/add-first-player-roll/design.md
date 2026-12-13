## Decisions
- After `start`, the state holds `opening`: place groups (a group of two or more is an unsettled tie), the round, this round's rolls and the time left. During it the `roll` action means "roll for the first turn". When everyone waiting has rolled, ties split by total; remaining ties start a new round (max 5); otherwise `started` is emitted and the first turn begins. `rollForRest` (host, confirmed) and the clock (20 s per round, paused with the game) roll for anyone left. Rolls are kept in `state.openingRolls`.
- The game clock waits during the opening roll; the server keeps ticking because the opening clock counts as running.
- The phone swaps its tabs for a dice-only screen while `opening` is set; the shake runs for at least the usual reveal time, and reduced motion skips it.
- The board shows the "Who goes first" sign in the empty slot of the centre stage while `beforeFirstRoll` holds (first player, not rolled, everyone on the start square).
- Sign edges: the SVG displacement filter is removed because displaced edges are not anti-aliased and look pixelated when scaled up; uneven border radii keep the hand-cut feel.
- Full screen uses the Fullscreen API on the document element; the button hides when the API is missing.
- Selects use `appearance: none` with an inline SVG chevron positioned at the right, centred vertically.
