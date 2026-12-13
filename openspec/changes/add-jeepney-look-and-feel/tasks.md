# Tasks

## 1. Style foundations

- [x] 1.1 Choose the four font families, check each licence allows bundling, and record family, licence and source in `docs/CONTENT-ORIGINALITY.md`; verify the file lists all four with a licence that permits redistribution
- [x] 1.2 Bundle the fonts with the web build (subset to Latin plus the peso sign, `font-display: swap`) and add the shared colour and type variables to the stylesheet; verify a test confirms the built app requests no font from another host, and that the page still renders with the font files blocked
- [x] 1.3 Add a build size check that fails when the compressed web build exceeds 500 KB; verify `pnpm build` reports the size and a deliberately oversized build fails the check

## 2. Art module

- [x] 2.1 Add the sign components (district, transit, utility, tax, card, corner, and a plain fallback for an unknown kind) with the edge-roughening filter on backgrounds only; verify component tests for each kind and a negative test that an unknown kind still shows the square's name
- [x] 2.2 Add the pictures for all non-district squares with screen-reader names, and the lookup table from square to picture; verify a content test passes for all 15 non-district squares and fails, naming the square, when one entry is removed
- [x] 2.3 Add the 8 vehicle token drawings coloured from each token's colour, including the detained look; verify a component test renders all 8 token ids in their colours and a negative test that an unknown token id falls back to a plain marker without throwing
- [x] 2.4 Add the 21 district landmark drawings and their lookup table; verify a content test passes for all 21 districts and fails when one is missing
- [x] 2.5 Add the art entries (pictures, tokens, landmarks) to the originality checklist in `docs/CONTENT-ORIGINALITY.md`; verify by review that every drawing is listed as made for this game

## 3. Board look (`board-presentation`)

- [x] 3.1 Rebuild the board from the art module: upright names, colour bands, prices on unowned properties, owner badges, houses and tower, the faded mortgaged look; verify component tests for an unowned district, an owned district with 2 houses and no price, a mortgaged property that keeps its badge, and a property returned to the bank showing its price again
- [x] 3.2 Draw tokens on squares with a fixed fan-out pattern per count; verify tests for 1 and 8 tokens on one square (all 8 present and distinct), a detained token differing from a visiting one, and a player who is out having no token
- [x] 3.3 Build the centre stage (title, turn banner, dice, landed sign with landmark, latest public event); verify tests for a landing on an owned district (sign, owner, rent) and for the state before the first roll (no dice total, no landed square)
- [x] 3.4 Build the player placards (token, nickname, property count, sets, status) with no cash during play; verify tests for 4 players with the current one highlighted, 8 players with 16-character nicknames, final cash and net worth shown only after the game ends, and a negative test that no placard contains a cash amount while the game is in progress
- [x] 3.5 Size the layout from the screen for wide and tall windows; verify Playwright checks at 1920 by 1080 (square names at least 16 pixels, turn banner, dice total, landed name and nicknames at least 32 pixels, no other stage or placard text under 20 pixels, the two longest square names inside their squares) and at 1280 by 720 (no scrolling, no overlapping text)
- [x] 3.6 Check text contrast for every text and background pair in the palette; verify a test computes each ratio and fails below 4.5 to 1

## 4. Movement data (engine)

- [x] 4.1 Add `steps` to the public `moved` event (negative when moving backwards); verify engine tests for a forward roll, a "go back" card giving a negative value, a move past Kilometer Zero, and that being sent to Presinto produces `detained` without a start payout
- [x] 4.2 Confirm the event still carries nothing private; verify the existing visibility tests pass and a new test asserts a `moved` event contains only player, destination and steps

## 5. Animation planner (`game-animation`)

- [x] 5.1 Write the pure planner for dice, hops, direct jumps, landing and turn change; verify tests that a roll of 7 gives 7 hops in order, a backwards move gives backward hops, a detention gives one jump with no payout step, an old `moved` event without `steps` takes the forward path, and an event for a player who is out gives no steps
- [x] 5.2 Add payment, purchase, building, mortgage, card and Huli Ka! steps; verify tests that rent gives a coin step with the public amount, a trade gives no coin step and no amount, a declined purchase gives no stamp, and a drawn card gives a card step with its text
- [x] 5.3 Enforce the time budget in the planner; verify a test that every ordinary turn (roll, move, land, one payment or purchase) totals 4 seconds or less for each dice total from 2 to 12
- [x] 5.4 Make the planner's event handling exhaustive so a new event type fails the type check until handled; verify by a type-level test or a deliberately unhandled case failing `pnpm typecheck`

## 6. Animation player (`game-animation`)

- [x] 6.1 Build the player (`latest`, `shown`, queue) behind a small stage interface, and draw the board from `shown`; verify tests with a fake stage that steps run in order, each step updates `shown`, and an empty queue leaves `shown` equal to `latest`
- [x] 6.2 Add catching up (speed up, then skip) and the hidden-tab rule; verify tests that 30 events in one second end on the current public state within 6 seconds, and that a hidden tab drops its queue
- [x] 6.3 Add the resync check; verify negative tests that an event naming an unknown square, an unknown player or a mismatched position drops the queue and shows the current state
- [x] 6.4 Treat the first state after a connection as a snapshot; verify tests that a fresh connection and a reconnection animate nothing from before, and that events arriving afterwards do animate
- [x] 6.5 Add the three motion levels with the board control, the reduce-motion default, the automatic switch on a sustained low frame rate, and stopping loops while paused; verify tests for off (changes appear at once), reduce motion (no travel, shake or bounce), a simulated slow frame rate switching to simple and saying so, and no repeating animation while paused
- [x] 6.6 Check the flash limit; verify a test that no keyframe set changes brightness or visibility more than 3 times a second at any level
- [x] 6.7 Fall back to the off level when the browser lacks the animation feature; verify a test with the feature removed that the board still updates and nothing throws

## 7. Sound (`game-sound`)

- [x] 7.1 Add the `sound` message to the protocol and message schema; verify tests that on and off are accepted and that a missing, non-boolean or oversized value is refused as a bad message
- [x] 7.2 Store the room's sound setting, default on, and send it after `welcome` and on change; verify server tests that a new room is on, that a change reaches the board and all seats, that it survives a reconnect and a Durable Object restart, and that sending the same value notifies nobody
- [x] 7.3 Restrict changes to the board and the current host; verify negative tests that a non-host seat and a join-link device are refused, and that after a host handover the new host can change it and the old host cannot
- [x] 7.4 Build the sound module (one function per effect, generated in the browser) played from animation steps; verify tests with a fake audio system that a roll plays the dice sound when on, plays nothing when off, and that skipped steps play nothing
- [x] 7.5 Handle blocked or missing audio; verify tests that a board with audio blocked shows the "tap for sound" prompt and keeps playing the game, and that one effect throwing does not stop the others or the board
- [x] 7.6 Add the mute control to the board and to the host's phone only; verify component tests that both controls show the room's value, that a non-host phone has no control, and that phones never call the sound module

## 8. Phone look and feel (`phone-presentation`)

- [x] 8.1 Restyle the phone screens with the shared variables and sign-shaped property cards (name, band, buildings, mortgage, landmark), keeping button names and roles; verify component tests for an owned district card with 1 house, the empty state when a player owns nothing, and that the existing phone tests still pass
- [x] 8.2 Add press feedback and the refusal wiggle using `aria-disabled`; verify tests that a press on End turn sends one action, a press on Roll out of turn sends nothing and shows the refusal, and 5 quick taps on Buy make one purchase
- [x] 8.3 Add the phone's dice reveal; verify tests that an accepted roll shows the shake and then the values, that it reveals with no board connected, and that a refused roll stops the shake and shows the reason with no dice values
- [x] 8.4 Add the private cash count; verify tests that the player's own balance counts to the new amount and a negative test that the phone renders no balance or count for any other player during play
- [x] 8.5 Add the turn signal with vibration where available; verify tests that the signal shows and vibration is called once when the turn starts, and that a device without vibration shows the signal with no error
- [x] 8.6 Add calm mode for reduce-motion phones; verify tests that dice appear without a shake and an unavailable button shows a refusal colour and message without wiggling and sends nothing
- [x] 8.7 Check small screens and touch targets; verify Playwright checks at 320 pixels wide that no button or card is cut off and every button is at least 44 pixels in each direction

## 9. End-to-end checks

- [x] 9.1 Add a Playwright game that plays several turns with animation on and asserts the board ends each turn matching the public state; verify `pnpm e2e` passes
- [x] 9.2 Add a Playwright check that scans the board's text and accessible names during rent, tax, card and Kilometer Zero payments and fails if any player's balance appears; verify it passes, and fails when a balance is deliberately rendered on a placard
- [x] 9.3 Add Playwright checks for a board refresh mid-move (final square, no replay) and for a burst of auto-played turns (caught up within 6 seconds); verify both pass
- [x] 9.4 Add Playwright checks that the host can mute and unmute, that the setting survives a board refresh, and that a non-host phone cannot change it; verify all pass
- [x] 9.5 Run `pnpm test`, `pnpm lint`, `pnpm typecheck` and `pnpm e2e` and record the real output in the pull request; verify all four pass
- [ ] 9.6 Deploy to the preview address and play one full game on a television with at least 3 phones, including one iPhone; verify by the owner's sign-off that names are readable from the couch, a normal turn does not feel slow, and nothing shows cash on the board

## Workflow follow-up

- Deploy live only with the owner's go-ahead.
- After merge, archive the change so its four specs move into `openspec/specs/`.
