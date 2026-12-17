# Test sandbox

## Why

Many moments of the game are rare: a bankruptcy, a third double, eight players at the end. To look at one, Mark has to play a real game until it happens. That is slow, and some moments are never looked at on a small phone or a small TV.

## What Changes

- A new command, `pnpm sandbox`, opens a test page on this computer and the local Wi-Fi.
- The page lists every moment of the game by group. One tap puts a real game into the right state and plays the moment on a board and phones shown side by side on the page.
- The board and phones can be shown in any size, from a small TV to 4K and from a small phone to a tablet. The number of players, long names and the motion level can be changed.
- The page checks each screen by itself and lists what it finds: page errors, text that is cut off and parts that leave the screen. It can play every moment in a row.
- Free tools for anything the list does not have: choose the next dice and card, set cash, give places, move the turn and move the clock.
- A real TV or phone on the same Wi-Fi can open the same test game.

## Who it is for

The owner and people who work on the game. Players never see it. Out of scope: testing YouTube playlists and real network failures, recording videos, and replacing the automatic tests.

## What can go wrong

- **It reaches players.** The page is only in the build made by `pnpm sandbox`. The normal build has no sandbox code, and the server refuses its requests unless it runs with the local-only test setting. A test checks both.
- **Misuse on the Wi-Fi.** While it runs, anyone on the same Wi-Fi can open it and change the test game. It holds no real game: its rooms are kept apart from `pnpm dev`. Accepted.
- **Failures.** If a step is refused or the server stops, the page says which step failed and why, and can play it again.
- **Bad input.** Wrong numbers, unknown places and unknown players are refused, and the game stays as it was.
- **A moment is forgotten.** A test fails when an event, a card or a kind of place has no moment in the list.
- **False alarms.** The automatic check can report something that looks fine. It only lists what it sees; a person decides.
- **Privacy.** Test games use made-up names. Nothing leaves this computer.
- **Edge cases.** Two to eight players, the longest names, a new moment started while another one plays (the old one stops).
