# Design

## Context

Local test hooks already exist (`TEST_HOOKS`): they choose dice, move the clock and set cash and owners. The rules engine is pure, so any state can be built by playing real actions on a copy.

## Decisions

- **One real room.** The page makes a room on the local server, takes all eight seats over normal connections and keeps them open. Board and phones are the real pages in frames, so what is tested is what players get.
- **Scenarios are data.** `apps/web/src/sandbox/scenarios.ts` has, for each one: a name, what to look for, how to set the game up, and steps (who does what, with which dice). Setting up uses the engine itself.
- **New hooks,** refused without `TEST_HOOKS`: read the whole state, replace it, and do one action as a given player. The action goes through the same path as a player's: checked, saved and sent to everyone.
- **Frames reload for each scenario,** so nothing is left over from the one before.
- **More than one phone in one browser.** Phones keep their seat in the browser's storage, which all frames share. In the sandbox build each frame's address says who it is, and everything it stores gets that name in front.
- **Its own build.** `vite.sandbox.config.ts` starts the app from `src/sandbox/main.tsx` and builds into `dist-sandbox`, served on port 8791 with its own rooms. The normal build starts from `src/main.tsx`, which never mentions the sandbox, so none of it can be in there.
- **The check** looks in each frame for page errors, for parts outside the screen and for text wider than its box.

## What can go wrong

Handled as the proposal says. The server refuses the new hooks in the same place as the old ones, and a server test covers it. A build test looks for the sandbox in the normal build.

## Risks

Frames on one computer are not a real phone: touch, speed and the phone's own bars differ. The page therefore also gives codes to open the same game on real devices.
