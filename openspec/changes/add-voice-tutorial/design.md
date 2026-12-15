# Design

## Context

See `proposal.md` for the motivation and the grill log. What exists today:

- One Durable Object per room (`apps/server/src/room.ts`) keeps room settings in a meta table (sound, music, motion) and broadcasts them; host-only messages are checked there. `PROTOCOL_VERSION` is 6.
- The board (`apps/web/src/board/`) already plays sound effects and the host's music, and has a "Tap for sound" button because browsers block audio until a tap.
- Phones render the lobby (`phone/Lobby.tsx`) and the host's options (`phone/Session.tsx`).
- The owner has an ElevenLabs free account. The key is in `~/.elevenlabs-key` on the developer's Mac (private file, never committed). The free plan cannot use Voice Library voices through the API; the built-in "Bella" voice works with the multilingual model.

## Goals / Non-Goals

**Goals**
- The tour is data: chapters and lines in one script file, so wording can change without touching code.
- The room is the source of truth for where the tour is, so every screen agrees and refreshes resume.
- The game never calls ElevenLabs; audio is static files served by our app.

**Non-Goals**
- No practice round, no player input during the tour.
- No live text-to-speech in the browser.
- No other languages, no human narrator.

## Decisions

### 1. Script file
`apps/web/src/tutorial/script.ts` holds the chapters. Each step has an id, a target (a board element by data attribute, such as `[data-square="9"]`, `[data-placard]`, the dice, the centre sign, or a phone tab id for the phone chapter), and its line in `en` and `tl`. First-time tips live in the same file with their trigger event. A test checks every step has both languages, every target exists in the rendered board or phone, and no line contains emoji.

### 2. Audio generation is a developer script, not part of the build
`tools/tutorial-voice/generate.ts` reads the script, and for each line whose text changed (by hash) calls ElevenLabs text-to-speech with Bella, the multilingual model, and `language_code` `fil` or `en`. It writes mono MP3 at a low bitrate to `apps/web/public/tutorial/<lang>/<id>.mp3` and a `manifest.json` with each file's hash and duration. The key is read from `~/.elevenlabs-key`, never printed or logged. The generated files are committed.
- *Why:* free-plan credits are about 10,000 characters a month, so only changed lines are regenerated; committing files means anyone can run the game without a key.
- *Alternative:* generate during `pnpm build` (needs the key on every build machine and spends credits on each build).

### 3. Tour state in the room
The room stores `tutorial: { playing, paused, chapter, step, lang, tips }` in its meta table and broadcasts it. New client messages: `{t:"tutorial", cmd:"start"|"pause"|"resume"|"next"|"prev"|"stop"}`, `{t:"tutorialLang", lang:"en"|"tl"}`, `{t:"tutorialTips", on:boolean}`. Only the host's seat may send them (same check as motion); the schema rejects anything else. Start is refused outside the lobby; starting the game sets `playing` to false.

Who advances steps: the board does. When a line ends, the board sends `{t:"tutorialStep", chapter, step}`; the room accepts it only from a board connection and only if it is the next step of the current state, so two boards cannot skip ahead twice. If no board is connected, the tour stays on its step.

### 4. Playing a step on the board
A `TutorialLayer` over the board dims everything with a mask cut around the target's rectangle, draws a soft yellow outline, and shows the caption at the bottom, or in the middle or at the top when the bottom would cover what is lit. The phone chapter shows a drawn phone (reusing the phone's real tab labels) in the centre. Audio plays through one `HTMLAudioElement`; while it plays, the music player's volume drops (`game-sound` change). If the file errors, the step uses a timer of about 60 ms per character, minimum 2.5 s, and the layer says the voice could not load.

### 5. Phones
In the lobby, phones show the current chapter name and, for the host, the controls card (play/pause, previous, next, stop, language, tips). During the phone chapter, each phone adds a highlight ring to the tab named by the current step.

### 6. Tips
The board watches public events for each trigger (first `rolled` with doubles, first `detained`, first time the current player completes a colour set, first `inDebt`, first `offerOpened`) and remembers which have played this game in the room state (`tipsPlayed`), so a refresh does not replay them. Tips play only if `tips` is on, and queue as the spec says.

## What can go wrong (how each is handled)

- **Sound blocked:** the existing tap-for-sound flow; captions start regardless.
- **Audio fails to load:** decision 4's text-length timer and notice.
- **Phone locks or disconnects / late join / board refresh:** state in the room (decision 3); every client renders the current step on connect.
- **Bad input:** schema refuses unknown commands, chapters and languages; `tutorialStep` only from a board and only the next step.
- **Misuse:** host-only commands; tips once per game.
- **Permissions:** host-only checks on the server with tests for a non-host and a seatless device; host leaving stops the tour.
- **Privacy:** fixed text, example names, no player data; the key stays local (decision 2) and a test checks no ElevenLabs address appears in the web build.
- **Edge cases:** Start game ends the tour; two boards are safe (decision 3); tips queue and drop after 10 seconds late.

## Migration

New meta fields default to `{ playing: false, lang: "en", tips: true }`. `PROTOCOL_VERSION` goes up so old pages reload.

## Open Questions

None. The owner approved the script on 2026-12-15 and asked for the latest changes to be in it: rolling for who goes first, the rent on each square, property details, the ping and Pay rent.

## Changes after the owner's first listen (2026-12-15)

- **Taglish with moods.** Each line can carry a `mood` (happy, excited or sad; friendly otherwise). It is sent as a tag before the text, with the `eleven_v4` model, and never shows in the caption. English lines stay on the multilingual model, so their recordings are kept.
- **Real screens instead of copies.** The drawn phone and the simplified middle of the board were copies that fell behind the game. The tour now draws the game's own phone screens and centre panel with the example game, set up per line by `sceneFor`. The phone is inert, so nothing on it can be pressed, and the button the voice names has a ring.
- **Two English lines corrected.** Options said every player can change sound and motion, and trading said any player can trade at any time. Both now match the rules.
