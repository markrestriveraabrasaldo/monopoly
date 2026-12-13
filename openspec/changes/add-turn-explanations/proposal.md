## Why

While testing, Mark thought two correct rules were bugs: rolling again after doubles, and the Roll button while in Presinto. Nothing on the board or the phone says why these happen, and many players have never played this kind of board game. The project rule (AGENTS.md, "Explain the game on screen") asks every screen to say what is happening and what each player can do.

## What Changes

- The phone shows one plain line saying what the player can do right now: roll, buy or skip, raise money, build, trade, end the turn, or (when it is not their turn) what they may do while waiting.
- After doubles, the phone and the board say "Doubles! Roll again", and warn when one more double would send the player to Presinto.
- In Presinto, the phone lists the three ways out (pay, use a release card, roll for doubles) and labels the roll as a try with its number, "try 2 of 3". The board says the same in a short line under the turn banner.
- History lines say why things happened: doubles, three doubles in a row, a missed try in Presinto (with its number), and how a player got out.
- The public view gains two public numbers the screens need: the current turn's doubles count and each player's failed Presinto tries.

## Capabilities

### New Capabilities

### Modified Capabilities
- `turn-play`: players are told what is happening and what they can do on and off their turn.

## Who it is for

Every player, most of all people new to the genre; the host reads the same board.

Out of scope: a full rules page or tutorial, explanations for trades and mortgages beyond the "what you can do" line, and changes to any rule.

## What can go wrong

- **Wrong hint:** a hint that disagrees with what the server allows would mislead. Hints are worked out from the same public view the buttons use, and tests cover each turn state.
- **Privacy:** the new numbers (doubles this turn, failed Presinto tries) are already visible to everyone at the table from the dice and history; no cash or hand detail is added to the board.
- **Clutter on small phones:** the hint is one line of short text and wraps; the 320 px phone test still checks for overflow.
- **Stale text during animation:** the board shows the hint from the view it is drawing, so it never runs ahead of the animation.
- **Edge cases:** a player out of the game or disconnected gets no turn hints; a paused game says it is paused instead.

## Impact

`packages/engine` (view fields, event detail), `apps/web` phone hand and board centre, history text, tests.
