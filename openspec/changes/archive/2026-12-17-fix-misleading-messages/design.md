# Design

## Context

`explain.ts` writes the waiting line, `format.ts` writes the reason for going out, and tips play from a queue on the board.

## Decisions

- **The engine decides "could still raise money"** when a player declares bankruptcy: true if they own a building or an unmortgaged place. The page cannot know this later, because the places have already moved.
- **Bankruptcy by the timer** always sells and mortgages first, so "even after selling everything" stays right there.
- **The tip checks the open offers** in the public state. Other tips keep their full length, because their moment does not end.

## What can go wrong, handled

Old pages reload through the protocol version. Old saves use the shorter words. The fade uses the narrator's existing stop.

## Risks

None beyond wording. Going back is a normal revert.
