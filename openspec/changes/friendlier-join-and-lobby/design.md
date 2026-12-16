# Design

## Context

`Lobby.tsx` is used by the host and guests. The vehicle drawings are already on the phone for the turn sign.

## Decisions

- **Order follows what a host needs to start.** Music is optional, so it comes after Start game.
- **Guests get sentences, not greyed menus.** "Each turn lasts up to 90 seconds" reads better than a disabled box.
- **The explanations come from the settings' values,** so they change with them.

## What can go wrong, handled

Names and vehicles are still decided by the server. The drive-in plays only for a join that arrives live, and not on reduce motion.

## Risks

The host is used to the old order. The sample shows the new one before it is built.
