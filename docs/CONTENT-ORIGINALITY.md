# Content originality checklist

Manila Tycoon Exposed is an original game in the property-trading genre. Game mechanics (dice, buying, rent, colour sets, building, mortgages, trading) are common to the genre and are fine to use. Everything a player reads or sees must be our own.

Check every change to `packages/engine/src/content/`, `apps/web/src/art/` and `apps/web/src/sound/` against this list before merging.

## Must be our own

- [x] **Game title**: "Manila Tycoon Exposed".
- [x] **Board layout**: a 40-space loop with 10 spaces per side, 8 colour sets (Maroon and Leaf have 2 districts, the others 3), 4 transit stations, 2 utilities, 2 tax squares and 6 card squares, in an order designed for this game.
- [x] **Square names**: real Metro Manila neighbourhoods and transit stations (public place names), plus invented names for utilities (Kuryente Co-op, Tubig Works), taxes (Barangay Clearance Fee, Traffic Fine) and corners (Kilometer Zero, Presinto, Luneta Rest Stop, Huli Ka!). No real company or brand is used as a square.
- [x] **Colour set names**: Maroon, Leaf, Sky, Rose, Mango, Chili, Gold, Navy.
- [x] **Decks**: "Tsismis" and "Suerte", with card text written for this game and set in Manila. No card reuses the wording of a card from an existing commercial board game.
- [x] **Tokens**: local vehicles (jeepney, tricycle, bangka, kalesa, pedicab, provincial bus, taxi, habal-habal).
- [x] **Numbers**: prices, rents, building costs, starting cash and fees were set for this game's 40-space board.
- [x] **Art**: every drawing was made for this game as simple shapes in code (`apps/web/src/art/drawings.ts`), not traced or copied from any photo, logo or other game:
  - 8 vehicle tokens: jeepney, tricycle, bangka, kalesa, pedicab, provincial bus, taxi, habal-habal.
  - 11 pictures for the non-district squares: Kilometer Zero marker, Presinto, Luneta Rest Stop, Huli Ka!, train (4 transit stations), Kuryente Co-op, Tubig Works, clearance fee, traffic fine, Tsismis and Suerte.
  - 22 district landmarks (one per district), each a generic building type for the area (a market stall, a church, a shoreline, towers), not a real company's building, sign or logo.
  - Moment drawings (`apps/web/src/art/moments.ts`): a crown, gold, silver and bronze medals numbered by place, a peso coin, a banknote with no amount, a tow truck, a string of fiesta bunting and the release card's logo (a gold key on a round green and gold seal), a sleeping TV for the reminder under the join QR, and a TV with a small board and a phone scanning a code for the start page. The smoke puffs and the cardboard "Sira!" sign are plain CSS shapes. All drawn for this game in the vehicles' style; none is an emoji, a stock icon or another game's winner, money or bankruptcy art.
  - The board's jeepney signboard style (cream signs, colour bands, painted lettering) is a general Filipino street-art look, not another game's board.
- [x] **Sound**: every effect is generated in the browser from tones and noise (`apps/web/src/sound/sfx.ts`). No recordings or sound files.
- [x] **3D models**: none.

## Fonts

Bundled with the app, unmodified, from the Fontsource packages (Latin subset files only). Nothing is loaded from a font host. All four are under the SIL Open Font License 1.1, which allows bundling and redistribution with software.

| Family | Used for | Licence | Source |
| --- | --- | --- | --- |
| Anton | square names, sign lettering | SIL OFL 1.1 | `@fontsource/anton` (The Anton Project Authors) |
| Bowlby One | headings, nicknames, amounts | SIL OFL 1.1 | `@fontsource/bowlby-one` (Vernon Adams) |
| Nunito | body text, buttons; its Latin Extended face supplies the peso sign | SIL OFL 1.1 | `@fontsource/nunito` (The Nunito Project Authors) |
| Kaushan Script | the game title | SIL OFL 1.1 | `@fontsource/kaushan-script` (Pablo Impallari, Igino Marini) |

## Never use

- The name, logo, trade dress or mascot of an existing commercial board game.
- That game's board layout, property or square names, card titles or card text, token designs or currency look.
- Real company names or logos as squares, cards or tokens.

## Review record

- 13 Dec 2026, change `add-playable-core`: reviewed every square name, deck name and card text in `packages/engine/src/content/manila.ts`. Rewrote four card texts during review that echoed well-known phrasing from an existing game (a "bank error" card, "go directly to detention, do not collect" wording, the "get out free" release card wording and the "advance to the nearest station" wording).
- 13 Dec 2026, change `add-jeepney-look-and-feel`: reviewed every token, square picture and district landmark drawing and every sound effect. All were made for this game; none uses a real brand, a logo or another game's art.
- 14 Dec 2026, change `finish-look-and-feel`: reviewed the crown, medals, coin, banknote, tow truck, smoke, "Sira!" sign and bunting. All were made for this game; the banknote and coin carry only the peso sign, no design from real currency.
- 15 Dec 2026, change `add-28-place-board`: reviewed the new order of the 40 squares, the new names (Leaf, Baclaran, PNR Tutuban), the moved card destinations and the Baclaran stall drawing. Forty squares with four stations is a common size for this kind of game; the order is our own. The stations are on squares 6, 13, 24 and 36, the utilities on 9 and 27, the fees on 5 and 37 and the cards on 3, 8, 15, 18, 29 and 34. Baclaran and PNR Tutuban are public place names, and the stall shows plain shirts with no brand.
- 15 Dec 2026, change `show-release-card`: reviewed the gold key logo, the name "Release card" and the words on the phones and the TV. The key and seal were drawn for this game; the card's name, colours, picture and wording are not those of another game's card.
