## Context
Rules are unchanged; only what players are told changes. The engine already tracks doubles per turn and failed detention attempts per player, but the public view hides both.

## Decisions
- Add `turn.doubles` and `players[].detentionTries` (null when not detained) to the public view, plus `maxDetentionTries` exported from the engine. Both are public information already visible from the dice.
- Add an optional `reason` to the `detained` event ("threeDoubles", "card", "square") and the try number to `stayedDetained`, so history lines can say why.
- One pure function `nextStep(view, seat)` in the web app turns the view into the phone's hint line, so every case is unit-tested without rendering.
- The board's hint line sits under the turn banner and uses the same view the animation is drawing.

## Risks
Hint text drifting from the server's refusals: the hint function uses the same conditions the buttons already use, and tests cover each state.
