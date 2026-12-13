# Proposal

## Why

The playable core works, but the board is flat grey boxes and nothing moves, so a game night feels like filling in a form. The owner played it on real phones and a TV on 2026-12-13 and wants it to feel like a real board game: a board with its own Manila character, pieces that drive around it, and big moments the whole room reacts to.

## What Changes

**Who it is for.** Players in one room watching the shared board screen (a TV of 40 inches or more, or a laptop) and holding their own phones. The host gets one extra control (mute). No new roles.

- **Jeepney signboard style on the board.** Every square is drawn as a hand-painted jeepney route sign: bold upright sign-painter lettering, the district's colour band, and red, yellow and blue stripes. Special squares carry a picture of what their name says (the Kilometer Zero road marker, a police station for Presinto, the park monument for Luneta Rest Stop, handcuffs for Huli Ka!, speech bubbles for Tsismis, a clover for Suerte, a train, a power pole, a faucet, a stamped paper, a traffic light).
- **Vehicle tokens.** The 8 tokens (jeepney, tricycle, bangka, kalesa, pedicab, provincial bus, taxi, habal-habal) are drawn after the real vehicles, each in its own colour.
- **District landmarks.** Each of the 21 districts gets a small drawn landmark. It shows on the large centre sign when someone lands there and on the phone's property card, not on the small board squares.
- **Built for a TV.** A large centre stage shows whose turn it is, the dice, the square just landed on and what just happened. Player placards show token, name, what they own and their status. The centre stage and placards are readable from about 3 metres on a 40-inch screen, with up to 8 players. Square names are smaller, so the centre sign repeats the square that matters right now in large type.
- **Animation on the board.** Dice tumble, tokens drive square by square, the landed square flips up as a big sign, coins fly for public payments, the turn banner changes, an owner badge is stamped on a purchase, buildings pop up, cards flip, Huli Ka! whisks the token to Presinto, Kilometer Zero pays out, and a mortgaged sign flips to a faded side. A normal turn's animation finishes in about 4 seconds.
- **Sound on the board.** Horn, coins, whistle, dice and card sounds play from the board screen only, on by default. The board and the host can mute.
- **Phones match and feel alive.** Phones take the same colours, lettering and sign-shaped property cards. They stay silent, with lively touch feedback: buttons squash and spring back, the Roll button shakes before the result shows, purchases are stamped, the player's own cash counts up and down, a refused tap wiggles, and the phone buzzes on the player's turn.
- **Rules and game flow do not change.** Animation and sound are display only. The server never waits for them.

**Out of scope** (later changes): winner celebration, bankruptcy exit animation, trade animation, idle motion while players think, auctions, house rules, remote play, accounts, an installable app, art by an illustrator (the art is built so it can be replaced), and translations.

## What can go wrong

**Failures**
- *Slow TV browser or old laptop cannot keep up.* The board measures its own frame rate and falls back to simple motion; an "animations off" switch on the board removes motion altogether. The game stays fully playable either way.
- *Many events arrive at once* (reconnect, auto-played turns, a fast player). Animations queue, then speed up, then skip, so the board is never more than a few seconds behind and always ends on the true state.
- *Refresh or reconnect in the middle of an animation.* The screen shows the current state at once and animates only what happens next.
- *A sound or font fails to load, or the browser blocks audio.* The game carries on silently or in a fallback font, and the mute control still reflects the real state.
- *Board screen closed.* Phones do not depend on it: the phone's own short dice shake reveals the result.

**Bad input**
- A mute request with a malformed value, or an event naming a square or player that does not exist, is refused or ignored without breaking the display.

**Misuse and abuse**
- A player spamming the mute control: only the host and the board may change it, and repeats of the same value do nothing.
- Tapping a button many times during its press animation: the action is still sent once, as today (action ids are reused on retries).
- Flashing or shaking effects: no effect flashes more than 3 times a second, and devices set to reduce motion get calm versions.

**Permissions**
- A player who is not the host must NOT be able to mute or unmute the room; a device on the join link must not either.
- Animations must never give a device information it could not already see.

**User privacy**
- Cash is secret during play (existing `state-visibility` rule). The board must not show, count or imply any player's cash total: only the already-public amount of a payment may fly across the screen. A player's cash count-up runs only on that player's own phone.
- No new personal data is collected. The sound setting is per room and holds no personal data. Fonts and sounds are served from our own app, so no player device calls a third-party server.

**Edge cases**
- 8 players with 8 tokens on one square: tokens fan out and stay identifiable.
- The longest names ("Bonifacio Global City", "Barangay Clearance Fee") and 16-character nicknames fit without overlapping.
- A token moving backwards ("go back 3 squares") or jumping to Presinto animates in the right direction.
- A player removed or bankrupt mid-animation: their token disappears and the queue moves on.
- Two boards open on the same room: both animate independently and agree at the end.
- A paused game: no animation is left looping.

**Accepted risks**
- Art drawn in code is serviceable, not illustrator quality. It lives in one place so better art can replace it later.
- Smart-TV built-in browsers vary. If one is too slow even in simple mode, the workaround is a laptop on HDMI.
- The phone's dice shake and the TV's dice tumble are timed alike but not synchronised, so one may finish a fraction of a second before the other.

## Grill decision log (2026-12-13)

**Decisions**
- Style: jeepney signboard, chosen over a generic cartoon, komiks print, paper cut-out, isometric and flat styles. Samples: https://claude.ai/artifact/9oiseExCGt9hxBZT2KXtWR
- Icons on special squares must match their names; tokens must resemble the real vehicles.
- District landmarks on the big centre sign and the phone property card only.
- TV first: big centre area readable on 40 inches and up; simple squares; no wobble or script lettering on small text.
- Animation scope: the core of every turn plus the big moments; winner, bankruptcy, trade and idle motion later.
- Phones: same look, light motion, lively taps, silent, buzz on your turn.
- Sound: board only, on by default, mute from the board or the host's phone.
- Defaults accepted without objection: automatic simple mode on slow screens, an animations-off switch, queue then speed up then skip, snap to the current state after a refresh, silent fallback when sound fails.

**Open risks left by the grill**
- Art quality (accepted, replaceable later).
- Slow smart-TV browsers (accepted, laptop workaround).

**Change from the grill log.** The log said phones would wait up to 3 seconds for the TV's dice. The design instead gives each phone its own short dice shake of the same length. It reaches the same goal (the phone does not spoil the roll) without the phone needing to know whether a board is connected.

## Capabilities

### New Capabilities
- `board-presentation`: how the shared board screen looks: sign-style squares, matching icons, vehicle tokens, landmarks, the centre stage, player placards, readability on a TV, and what must never appear on it.
- `game-animation`: how public game events are shown as motion on the board: which events animate, the time budget, catching up, recovering after a refresh, and the simple and off modes.
- `game-sound`: sound effects on the board screen, the room's mute setting and who may change it.
- `phone-presentation`: how the phone screen looks and responds to touch: matching style, press feedback, the dice reveal, the private cash count and the turn buzz.

### Modified Capabilities

None. Existing rules, visibility and session requirements are unchanged; this change adds presentation on top of the public and private views that already exist.

## Impact

- `apps/web`: the board view, the phone view and the stylesheet are restyled; new art, animation and sound modules; fonts and sound files bundled with the app.
- `packages/engine`: the public `moved` event gains the number of steps (negative for backwards) so the board can animate the right direction. No rule changes.
- `apps/server`: one new host-or-board message to set the room's sound setting, stored with the room and sent to the board and phones.
- Dependencies: none added at runtime; bundled open-licence fonts. App download size grows (fonts, sounds, drawings), with a budget set in the design.
- Tests: new unit tests for the animation planner and sound setting, component tests for the board and phone, and end-to-end tests for catch-up, refresh, the cash rule and mute permissions.
