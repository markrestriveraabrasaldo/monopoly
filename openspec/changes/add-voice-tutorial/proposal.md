# Proposal

## Why

Many players have never played a property-trading board game, and the rules are a lot to take in from text. The owner wants the game to teach itself on the shared screen, with a voice, in friendly Taglish or English, so a room of new players can learn by watching before they play.

## What Changes

**Who it is for.** Everyone in the room. The host starts and controls the tutorial from their phone; everyone watches the TV and their own phone. No new roles.

- **A guided tour on the TV.** From the lobby, the host taps "Play tutorial". The board dims everything except one element at a time (a property square, the dice, a player placard, Presinto, the centre sign) and a narrator explains what it does, with captions matching the voice. Nobody has to tap anything to follow it.
- **Eight chapters, about 4 minutes in English and 5 in Tagalog:** the goal; your phone; your turn (who goes first, dice, moving, doubles, Kilometer Zero, finding your token); properties and rent (price, owner badge, today's rent, colour sets, buildings); special squares (Suerte, Tsismis, taxes, transit, utilities, Presinto, Huli Ka!); money trouble (raising rent, mortgaging, selling, Pay rent, bankruptcy); trading (offers, mortgage fee, private cash); how it ends (game clock, winner).
- **The phone chapter shows on both screens.** The TV shows a large phone, with the game's own phone screens on it so it cannot go out of date, and the spotlight moving over its tabs, and every player's own phone highlights the same tab at the same moment.
- **Host controls on the phone:** play, pause, next chapter, previous chapter, stop, and the language (Taglish or English). Other phones say that the host controls the tutorial.
- **Short first-time tips during a game.** The first time something happens in a game (first doubles, first visit to Presinto, first chance to build, first debt, first trade offer), the board plays a voiced tip of 5 to 10 seconds with captions, in the room's tutorial language, without pausing the game. The host can turn tips off.
- **The voice.** Lines are generated once with ElevenLabs' "Bella" voice (multilingual model for English; for Taglish a newer model that can be told to sound happy, excited or sad, line by line) and shipped with the game as audio files. Taglish keeps the game's own words exactly as they appear on screen (Suerte, Presinto, Huli Ka!, Kilometer Zero, and button names like Buy). The last screen credits the voice.
- **Captions always.** Every spoken line is also on screen, so the tour works with the sound off.

**Out of scope:** a practice round where players tap along (the owner chose a watch-only tour), other languages, the look-and-feel moments (separate change), auctions, and recording a human narrator.

## Capabilities

### New Capabilities
- `game-tutorial`: the guided tour, its chapters and controls, the mirrored phone chapter, first-time tips, language, captions, and how it behaves when things go wrong.

### Modified Capabilities
- `game-sound`: the board's music gets quieter while the narrator speaks.

## What can go wrong

**Failures**
- *Browser blocks sound until someone taps the board.* Starting the tutorial first shows "Tap the board to turn on sound" on the TV; captions run regardless.
- *Audio files fail to load (weak Wi-Fi).* The tour plays with captions only, timed by text length, and the TV says the voice could not load.
- *A phone locks or disconnects.* The tour continues on the TV; the phone catches up to the current step when it returns.
- *The board refreshes mid-tour.* It rejoins the tour at the current step (the step lives in the room), without restarting.
- *Generating the audio.* Done once on the developer's machine with the owner's ElevenLabs key; the game never calls ElevenLabs. If the service is down, the existing files stay in use.

**Bad input**
- A tutorial message with an unknown chapter, language or command is refused. Lines are fixed in the app; nothing typed by players is spoken.

**Misuse and abuse**
- A player spamming next or previous: only the host may control the tour, and repeated commands are cheap and idempotent.
- Tips repeating every turn: each tip plays at most once per game.

**Permissions**
- Only the host can start, pause, skip, stop or change the language. A player who is not the host, or a device on the join link without a seat, must NOT be able to.
- When the host leaves, the tour stops and the new host can start it again.

**User privacy**
- No personal data is involved: lines are fixed text, audio is static files served by our own app, and no player device contacts ElevenLabs.
- The tour shows example names and amounts only (made-up players), never a real player's cash. Tips during a game name only public facts (whose turn, which square).
- The ElevenLabs key stays on the developer's machine in a private file and is never committed or sent to players.

**Edge cases**
- Someone joins halfway: they see the tour from the current step.
- The host taps Start game during the tour: the tour ends at once and the game starts.
- Zero or one player in the lobby: the tour still plays (the host alone may watch it).
- Two boards on one room: both follow the room's tour step.
- Music playing: it dips while the narrator speaks and returns after.
- A tip due while another tip is playing: the second waits until the first ends, and is dropped if more than 10 seconds late.

**Accepted risks**
- Bella is an American voice speaking Tagalog; the owner listened to a sample and accepted it. Changing voices later means regenerating the files.
- The free ElevenLabs plan allows non-commercial use with credit. The game is free among friends. If it is ever sold, the audio must be regenerated on a paid plan.
- The free plan allows about 10,000 characters a month, so a full regeneration of both languages may need two months or a short paid month. Regeneration only redoes changed lines.
- The audio adds a few megabytes. It is loaded only when the tutorial or a tip first plays, not with the board.

## Grill decision log (2026-12-14)

**Decisions**
- When: the host starts a full tour from the lobby; short first-time tips during the game, which can be turned off; host can pause, skip, stop and pick the language.
- "Interactive" means the narrator goes to each element and spotlights it while explaining; not a practice round where players must tap.
- Voice: generated once and shipped with the game (option 1), with ElevenLabs. The free plan cannot use the Voice Library's Filipino voices through the API, so the owner chose the built-in "Bella" after hearing samples in both languages.
- Language: friendly Taglish and English. The first version was in formal Tagalog; the owner found it confusing and asked for simpler Taglish with a friendlier tone (2026-12-15). Game words stay as on screen.
- Chapters: the 8 listed above, about 4 minutes, each skippable.
- The phone chapter is shown on the TV as well, to avoid confusion.
- Failures: tap-for-sound first, captions always, late joiners see the current step, phones catch up, host leaving stops the tour, Start game ends it, captions only if the audio fails ("i like this").

**Open risks**
- Licence of free-plan audio (non-commercial, credit): accepted for a free game.

**Negative scenarios for the spec**
- WHEN a player who is not the host sends a tutorial command THEN it is refused.
- WHEN the audio cannot load THEN the tour runs with captions and says the voice could not load.
- WHEN the browser blocks sound THEN the board asks for a tap and captions still run.
- WHEN the host starts the game during the tour THEN the tour ends at once.
- WHEN tips are off THEN no tip plays.
