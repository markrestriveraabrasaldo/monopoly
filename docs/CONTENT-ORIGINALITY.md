# Content originality checklist

Manila Tycoon Exposed is an original game in the property-trading genre. Game mechanics (dice, buying, rent, colour sets, building, mortgages, trading) are common to the genre and are fine to use. Everything a player reads or sees must be our own.

Check every change to `packages/engine/src/content/` (and, later, art and sound) against this list before merging.

## Must be our own

- [x] **Game title**: "Manila Tycoon Exposed".
- [x] **Board layout**: a 36-space loop with 9 spaces per side, 7 colour sets of 3 districts, 3 transit stations, 2 utilities, 2 tax squares and 4 card squares, in an order designed for this game.
- [x] **Square names**: real Metro Manila neighbourhoods and transit stations (public place names), plus invented names for utilities (Kuryente Co-op, Tubig Works), taxes (Barangay Clearance Fee, Traffic Fine) and corners (Kilometer Zero, Presinto, Luneta Rest Stop, Huli Ka!). No real company or brand is used as a square.
- [x] **Colour set names**: Maroon, Sky, Rose, Mango, Chili, Gold, Navy.
- [x] **Decks**: "Tsismis" and "Suerte", with card text written for this game and set in Manila. No card reuses the wording of a card from an existing commercial board game.
- [x] **Tokens**: local vehicles (jeepney, tricycle, bangka, kalesa, pedicab, provincial bus, taxi, habal-habal).
- [x] **Numbers**: prices, rents, building costs, starting cash and fees were set for this game's 36-space board.
- [ ] **Art, 3D models, sound**: not in this change; the look-and-feel change must follow the same rule.

## Never use

- The name, logo, trade dress or mascot of an existing commercial board game.
- That game's board layout, property or square names, card titles or card text, token designs or currency look.
- Real company names or logos as squares, cards or tokens.

## Review record

- 13 Dec 2026, change `add-playable-core`: reviewed every square name, deck name and card text in `packages/engine/src/content/manila.ts`. Rewrote four card texts during review that echoed well-known phrasing from an existing game (a "bank error" card, "go directly to detention, do not collect" wording, the "get out free" release card wording and the "advance to the nearest station" wording).
