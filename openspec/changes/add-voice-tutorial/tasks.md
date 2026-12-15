# Tasks

## 1. Room state and messages (server)

- [x] 1.1 Add the tutorial state to the room meta (playing, paused, chapter, step, lang, tips, tipsPlayed) with defaults, broadcast it, and bump `PROTOCOL_VERSION`; verify server tests that a new room has the defaults and a reconnecting client receives the current state
- [x] 1.2 Accept host-only `tutorial`, `tutorialLang` and `tutorialTips` messages; verify tests that the host's commands change the state, a non-host's and a seatless device's are refused, unknown commands, chapters and languages are refused, and start is refused during a game
- [x] 1.3 Accept `tutorialStep` only from a board and only for the next step; verify tests that a phone's step is refused, a repeated or skipped step is refused, and two boards cannot advance twice
- [x] 1.4 End the tour when the game starts and stop it when the host leaves; verify tests for both

## 2. Script and audio

- [x] 2.1 Write `tutorial/script.ts` with the 8 chapters and the 5 tips, each line in English and Tagalog with game words as on screen; verify a test that every step has both languages and a known target, and that no line contains emoji
- [x] 2.2 Show the owner the full script in both languages for approval before generating audio; record the approval in the PR
- [x] 2.3 Write `tools/tutorial-voice/generate.ts` (Bella, multilingual model, regenerate changed lines only, key read from `~/.elevenlabs-key` and never printed); verify a unit test with a fake HTTP client that unchanged lines are skipped and the key never appears in output or files
- [x] 2.4 Generate the audio and manifest and commit them; verify the manifest lists every line in both languages and the total size is under 5 MB

## 3. Board

- [x] 3.1 Build the tutorial layer: spotlight mask, outline, caption, drawn phone for the phone chapter; verify component tests that the target is lit and the rest dimmed, captions match the line, and the phone chapter highlights the named tab
- [x] 3.2 Play lines with the audio element, advance steps, and fall back to captions on load errors; verify tests with a fake audio element for a normal line, a failed file (text-length timer and notice), pause and resume, and sound off
- [x] 3.3 Lower the music while a line plays; verify a test that the music volume drops during a line and returns after, and that a failed line leaves it unchanged
- [x] 3.4 Play first-time tips per trigger, once per game, queued and dropped after 10 seconds late, only when tips are on; verify tests for first doubles, a second doubles with no tip, tips off, and two tips at once
- [x] 3.5 Show "Tap the board to turn on sound" when audio is blocked and resume the current step after a refresh; verify tests for both

## 4. Phones

- [x] 4.1 Add the host's tutorial card in the lobby (play/pause, previous, next, stop, language, tips) and the chapter line for other phones; verify tests that the host sees the controls, others see "The host controls the tutorial", and taps send the right messages
- [x] 4.2 Highlight the current tab during the phone chapter; verify a test that the highlight follows the step and a phone that reconnects shows the current one

## 5. Wrap-up

- [x] 5.1 Check that no ElevenLabs address or key appears in the web build; verify a test over the built files
- [x] 5.2 Run `pnpm check` and `pnpm e2e` locally (never against preview or live) and record the output in the PR, plus samples of the tour in both languages for the owner (pictures with playable voice)

## 6. After the owner's first listen

- [x] 6.1 Rewrite the Tagalog lines in friendly Taglish and give happy, exciting and sad lines a mood; verify that a changed mood remakes only the Taglish line
- [x] 6.2 Show the game's own phone and centre screens in the tour, set up for each line; verify for every step that what it lights, and the button it names, are on screen
- [x] 6.3 The owner approves the new script
- [x] 6.4 Record the changed lines, play the whole tour in both languages, then `pnpm check` and `pnpm e2e`
