# Design

## Context

The engine action `handHost`, its message and the "You're the host now" news card on the new host's phone exist. `Session.tsx` shows "Make host" on every player row.

## Decisions

- **Keep `handHost`** and add one refusal: the chosen player must be connected.
- **No acceptance step.** Friends are in one room and can say so. The role can be passed back.
- **Only in Options during a game,** where the host's other controls are.

## What can go wrong, handled

The server decides who the host is. Phones only show it, so a lost or late tap can't make two hosts.

## Risks

Players used to "Make host" on the row look for it once. The new row is above the player list.
