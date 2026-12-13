# Design

## Context

See `proposal.md` for the motivation and the grill log. The constraints that shape the approach:

- The board (`apps/web/src/board/Board.tsx`) is one component fed only by the public view, and was written to be replaced by a richer board. Tokens are coloured dots with two letters; squares are plain boxes; `styles.css` has no animation.
- Every `state` message already carries the public view **and** the list of public events that produced it (`rolled`, `moved`, `rentPaid`, `bought`, `built`, `cardDrawn`, `detained` and so on). The board receives these today and only uses them for the history list. So animation needs no new game data, with one exception below.
- The board never receives cash: the server builds the board's view without it (`state-visibility`, "Secret cash"). Anything the board animates is therefore public by construction.
- The server is authoritative and never waits for a client. Phones act through acknowledged actions with ids that are reused on retries.
- The app is one Worker that also serves the web files. It must stay on the provider's free plan, and it is played on home Wi-Fi and on the deployed https link.
- Tests run in jsdom (Vitest) and in a real browser (Playwright). jsdom has no layout, no Web Animations and no audio.

## Goals / Non-Goals

**Goals**
- All art, lettering and sound in a small number of replaceable modules, so better art can be dropped in later without touching game code.
- Animation as a pure, testable plan (events in, timed steps out) with a thin player on top.
- The board always converges on the true public state, whatever happens to the animation.
- No third-party requests from players' devices.

**Non-Goals**
- No animation or sound library, no canvas or WebGL, no 3D.
- No change to rules, turn flow, visibility or persistence of game state.
- No synchronising of clocks between the TV and phones.
- Shake-the-phone-to-roll: iPhones need a motion permission prompt for it, so it is left for a later change.
- Winner, bankruptcy, trade and idle animations (see proposal, out of scope).

## Decisions

### 1. Art is inline vector drawings in one `art` module
Squares, pictures, tokens and landmarks are React components that return SVG, under `apps/web/src/art/` (`signs`, `icons`, `tokens`, `landmarks`), keyed by the ids already in the engine content (square index and kind, token id). A lookup table maps each non-district square to its picture and each district to its landmark; a content test fails if any is missing.

- *Why:* vector art stays sharp on a 65-inch TV, weighs little, can be coloured per player from the token's colour, and needs no image pipeline. One module means an illustrator's art can replace it later.
- *Alternatives:* PNG or WebP images (blurry when scaled, heavier, one file per colour); an icon font (single colour only); a sprite sheet (harder to recolour and to review).
- *Hand-painted feel:* a static SVG turbulence filter roughens sign edges, and each sign has a small fixed tilt derived from its index. The filter is applied to sign backgrounds only, never to text under 24 pixels and never to an element that is moving (filters on moving elements are slow).

### 2. Fonts are bundled with the app
Three open-licence families (a condensed face for square names, a heavy display face for titles and amounts, a rounded text face for body) plus one script face used only at large sizes. The font files are shipped in the web build and loaded with `font-display: swap`; nothing is fetched from a font host.

- *Why:* no third-party request from players' devices (privacy), and the game still looks right on a LAN with no internet.
- *Alternative:* linking a hosted font service: simpler, but leaks every player's IP address to a third party and fails offline.
- Each family's licence is checked and recorded in `docs/` before it is added (task 1.1).

### 3. The layout is sized from the screen, with a television as the main target
The board is a square sized to the shorter side of the window; placards sit beside it on wide screens and below it on tall ones. Type sizes are set relative to the board's size with lower bounds, so 1920 by 1080 meets the sizes in `board-presentation` ("Readable on a television") and 1280 by 720 still fits. Text on squares is always upright; side squares are wider than tall, so long names wrap to two lines. Up to 8 placards fit by shrinking their height in steps, never their type below the minimum.

- *Alternative:* a fixed 1920 by 1080 stage scaled with a CSS transform: simpler maths, but text goes soft on some TVs and it wastes space on laptops.

### 4. Animation is planned by a pure function and played by a thin player
`planTimeline(events, shown, content)` turns a batch of public events plus the view the board is currently showing into an ordered list of steps (`dice`, `hop`, `jump`, `land`, `coins`, `stamp`, `build`, `mortgageFlip`, `card`, `caught`, `turn`), each with a duration and the small change it makes to the shown view when it finishes (a token one square further, an owner badge, a building). It has no timers and no DOM, so it is unit-tested directly: an ordinary turn's durations add up to 4 seconds or less; a backwards move produces backward hops; a trade produces no coins.

The player keeps three things: `latest` (the newest public view from the server), `shown` (what the board draws) and the step queue. It runs steps one after another with the Web Animations API, applies each step's change to `shown`, and when the queue empties sets `shown = latest`.

- *Why this shape:* the board draws from `shown` only, so animation can never draw something the public view could not contain, and "end on the true state" is one assignment.
- *Alternatives:* CSS transitions triggered by state changes (cannot express "hop square by square" or ordering between coins and stamps, and cannot be sped up); an animation library (weight and another licence for what is a few transforms).
- The player talks to the page through a small `stage` interface (`animate(target, keyframes, options)`), so jsdom tests use a fake stage and Playwright covers the real one.

### 5. One engine change: `moved` says how many steps
The public `moved` event gains `steps` (negative when going backwards). The engine already computes it in `moveBy`. With it the planner knows the direction and the path; without it "go back 3" and "advance to Quiapo" are indistinguishable. `detained` already identifies a direct jump.

- Saved rooms may hold older `moved` events without `steps`; the planner then takes the shortest forward path. No migration is needed.
- *Alternative:* guess direction from the neighbouring events in the batch: fragile, and wrong for some card effects.

### 6. Catching up, resyncing and recovering
- **Budget.** The player tracks the queue's remaining duration. Up to 4 seconds: normal speed. Above that: steps play at 2 to 4 times speed. If the queue would still take more than 6 seconds, or the tab is hidden (browsers throttle hidden tabs), the queue is dropped and `shown = latest`.
- **Resync.** Before planning, each event is checked against `shown` (the player exists and is in the game, the square exists, the token is where the event expects). Any mismatch drops the queue and sets `shown = latest`.
- **Connect and refresh.** The first `state` after a connection opens is a snapshot: its events are not animated. `useRoom` marks it, since the socket layer already knows when it reconnected.
- **Paused game.** Looping effects (the turn pulse) stop while `public.paused` is true.

### 7. Three motion levels: full, simple, off
`full` is the default. `simple` replaces travel, bounces and shakes with short fades and is chosen automatically for devices that ask for reduced motion, or when the board measures a sustained low frame rate (average frame time above 40 milliseconds across 2 seconds of animation). `off` applies changes at once. The board has a visible control for the level, remembered in that browser. Automatic switching only ever goes from full to simple and says so on screen; it never switches back by itself. No keyframe set flashes more than 3 times a second at any level.

### 8. Sound is generated in the browser, on the board only
Effects are short tones and noise bursts built with the Web Audio API (a two-note horn, coin ticks, a whistle chirp, a dice rattle, a card flick, a thud). There are no audio files to licence or download. A sound is played by the animation step it belongs to, so skipped steps are silent.

- Browsers block audio until the page has been clicked. Creating a game on the board device is a click in the same page, which unlocks it; after a refresh the board shows a "tap for sound" prompt until it is tapped. Until then the game runs silently.
- If the audio system is missing or a sound throws, the error is caught and the step continues silently.
- *Alternative:* recorded samples: a nicer horn, but files to source, licence, credit and ship. The sound module has one function per effect, so samples can replace the synthesis later.
- *Accepted:* synthesised effects sound toy-like. That suits the style.

### 9. The room's sound setting lives on the server, outside the game state
A new message `{ t: "sound", on: boolean }` is accepted from a board connection or the current host's seat and refused (`not_host`) from anyone else, including join-link devices. The value is validated by the existing message schema, stored in the room's own storage beside the snapshot, and sent as `{ t: "sound", on }` to the board and all seats when it changes and after each `welcome`. A request for the value it already has does nothing. A room with no stored value is on.

- *Why not in the engine's settings:* those are lobby rules and part of the saved game state; sound is a display preference that must be changeable mid-game and has no effect on rules. Keeping it out leaves the engine untouched.
- *Why on the server at all:* the host mutes from their phone, which has no other way to reach the board, and the setting must survive a board refresh.

### 10. Phones: CSS-first, same tokens, private data stays put
Phones share the board's colour and type variables and the `art` module (sign cards, landmarks, token drawings).

- **Press feedback** is CSS on `:active` (squash and an ink ring), so it shows within one frame and costs nothing.
- **Unavailable buttons** stay focusable and pressable with `aria-disabled` instead of `disabled`, so a press can show the refusal wiggle and the reason; the click handler returns before sending anything.
- **Dice reveal.** After its own roll is accepted the phone shows the shaking control for about 1.2 seconds, then the values from the public view. It never asks whether a board exists. A refused roll stops the shake and shows the reason.
- **Cash count.** The phone animates between the previous and new value of its own `private.cash`. Other players' cash is not in the phone's data, so it cannot be shown.
- **Turn signal.** A coloured pulse plus `navigator.vibrate` when available; iPhones do not support it and get the visual signal only.
- **Reduce motion** on a phone swaps all of this for colour changes.

### 11. Size and speed budgets
Only `transform` and `opacity` are animated. The web build's compressed size stays under 500 KB in total (it is about 93 KB today); the build fails the size check otherwise. Fonts are subset to Latin plus the peso sign.

### How each "What can go wrong" item is handled

| Item | Handling |
|---|---|
| Slow TV or laptop | Decision 7 (automatic simple level, off switch); decision 11 |
| Many events at once | Decision 6 (speed up, then skip, end on `latest`) |
| Refresh mid-animation | Decision 6 (first state after connect is a snapshot) |
| Sound or font fails, audio blocked | Decision 8 (silent fallback, tap prompt); decision 2 (`swap` with system fallback) |
| Board screen closed | Decision 10 (phone's own dice reveal) |
| Malformed mute value, unknown square or player in an event | Decision 9 (schema validation); decision 6 (resync) |
| Mute spam | Decision 9 (host or board only; same value ignored) |
| Repeated taps | Unchanged action ids; decision 10 (handler returns early when unavailable) |
| Flashing | Decision 7 (3 per second limit, reduce motion) |
| Non-host or join-link device muting | Decision 9 (refused) |
| Cash on the board | The board's data has no cash (existing server rule); decision 4 (draws only from `shown`); placards show property counts; an end-to-end test scans the board for any balance |
| New personal data, third-party calls | None collected; decisions 2 and 8 (everything served by our own app) |
| 8 tokens on a square, long names, 16-character nicknames | Decision 3; tokens fan out in a fixed pattern per count |
| Backwards and direct moves | Decision 5 |
| Player removed mid-animation | Decision 6 (resync check) |
| Two boards on one room | Each has its own player and converges on the same `latest` |
| Paused game | Decision 6 |
| Art quality, smart-TV browsers, timing between phone and TV | Accepted risks, see proposal |

**Access control and privacy summary.** One new permission check (sound: host or board only). No new data about people. No new information reaches any device: the board and phones receive exactly the views they receive today, plus one on/off value.

## Risks / Trade-offs

- [Code-drawn art looks amateur next to commercial games] → Kept in one module and reviewed on a real TV before merge; replaceable by an illustrator's files without code changes elsewhere.
- [Web Animations or Web Audio missing on an old TV browser] → Feature-detected; the board falls back to the off level and silence.
- [The planner and the engine drift apart as events change] → The planner's event switch is exhaustive, so a new event type fails the type check until it is given a step or explicitly ignored.
- [Restyling the phone breaks existing end-to-end tests that find buttons by text] → Button names and roles are kept; tests select by role and name, not by class.
- [Bundle grows past the budget] → Size check in the build task; fonts subset; no libraries.
- [Animations make the game feel slower] → 4-second budget tested in the planner; the server never waits; the off level exists.

## Migration Plan

1. Ship as a normal deploy to the preview address, play one full game on a real TV with phones, then deploy live with the owner's go-ahead.
2. Rooms in progress during the deploy keep working: missing `steps` on old events and a missing sound value both have defaults.
3. Rollback is a redeploy of the previous version; the stored sound value is ignored by the old code.

## Open Questions

- Whether any synthesised sound should be replaced by a recorded sample after the first play test. This does not change the specs or tasks: the sound module has one function per effect.
