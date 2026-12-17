# Design

## Context

`Manage.tsx` and `Trade.tsx` read the public and private views. The drawn cards already exist as `OwnedSigns` and `PropertyCard`.

## Decisions

- **One function gives the reason** for each action and property (`whyNot(action, square)`), written from the public state and tested against the engine, so the page never disagrees with the server.
- **Reasons are visible text** when a card is open, not only after a tap. Tapping the greyed button still wiggles.
- **Drafts stay in the page's memory,** not on the server. Nobody sees a half-written offer.
- **"Completes a colour" is worked out from owners** after the swap. It states a fact and never says whether a deal is fair.

## What can go wrong, handled

The draft is checked again on every update from the server. The server stays the judge of every action.

## Risks

More pictures on one page: the small cards reuse drawings that are already loaded.
