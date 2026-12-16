# Design

## Context

`anim/plan.ts` turns public events into steps. Released, stayed, in debt and declined have no step today.

## Decisions

- **Full colour is worked out by comparing owners** before and after an event, so it also works for trades, bankruptcies and auctions without a new server event.
- **It comes after the stamp or the trade,** takes at most 2 seconds, and is the first to be shortened when the board is behind.
- **Between turns** the centre lists at most two players who are one place away, the closest to finishing first, and disappears when the dice roll.
- **Vehicles move to the inner edge** of the square and overlap each other before they overlap a name.
- **The clock warning** is a colour and size change once a second, well under three flashes a second.

## What can go wrong, handled

Calm and Off modes state each moment in words. Tests cover queueing and refreshes.

## Risks

An ordinary turn must still fit in 4 seconds. A full colour is not an ordinary turn and may add 2 seconds.
