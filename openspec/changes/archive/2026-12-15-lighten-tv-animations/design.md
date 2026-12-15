# Design

## Context

- `turn-glow` animates `box-shadow` on the current placard, which repaints the whole card on every frame.
- `.token` has nine chained `drop-shadow` filters, on the same element that moves and shakes.
- `FrameMonitor` (`anim/motion.ts`) averages frame times over 2 seconds of motion. One window above 40 ms fires once and switches Full to Simple until the board reloads or someone changes it.
- With both effects made cheap, any endless animation still costs about 29% in software drawing, because the browser redraws the screen for each frame. Stopping them all costs 1%.

This starts after the finished look and feel merges and is archived, because it changes the same requirement.

## Decisions

### 1. Animate only opacity and transform
The glow becomes a separate layer holding the finished shadow, whose opacity is animated. The card clips its contents, so the layer sits beside the card, not inside it. The vehicle outline moves to an inner element that never animates, and the moving wrapper has no filter. Other endless or long effects are checked against the same rule, and a test fails if an endless animation changes anything other than opacity, transform, translate or rotate.
- *Alternative:* pictures of each vehicle with the outline baked in. Kept as a fallback if a TV still struggles, since colours and sizes vary.

### 2. Judge by the typical frame, several times in a row
The monitor uses the median of each 2-second window of motion, so one long hiccup cannot decide it. It skips the first 3 seconds after load and any gap while hidden. Three slow windows in a row (median above 40 ms) reduce motion one step. A smooth window resets the count.

### 3. A step between Full and Simple
Steps: Full, then Full with extras trimmed, then Simple. The trimmed step is internal, not a fourth choice in the menu, because it is still Full to anyone watching. It caps confetti at a third, halves the sparks per firework, and stops puffs, flag sway and the pulsing part of the glow. The counters start again after each step. If the host or the board picks Full by hand, automatic steps stop until reload.

### 4. Screen check
A panel in the board's Settings built from `navigator.userAgent`, the window size and pixel ratio, the monitor's latest median and slowest frame, the motion step and the reason for the last change. Run test plays 5 seconds of vehicles, coins and confetti in the panel's own layer and reports frames per second. It also lists any page feature the board relies on that the browser lacks. The text is large enough to photograph from the sofa. It never shows the page address, which holds the room.

### 5. Measuring
A local script records processor use for the board while waiting, during a roll, rent, a trade, a bankruptcy and the celebration, with 4 and 8 players, before and after. Numbers go in the pull request. The target is at most half of today's use while waiting and during a roll. These are comparisons on one machine, not a promise about a TV, so the real check is the owner's.

## How each risk is handled

| Risk | Handling |
| --- | --- |
| Still too slow | Decision 3 ends on Simple; Screen check shows why |
| Look changes | Side-by-side pictures before the owner's review |
| Missing browser feature | Each line of the panel is read separately |
| Test pressed repeatedly or during a moment | One at a time, refused while a moment plays |
| Private details in a photo | Decision 4, with a test that no room id, secret, name or cash is in the panel |
| Sleep, hidden tab, pause | Not measured |

## Risks / Trade-offs

- Waiting longer before reducing means a slow TV may stutter for some seconds more. Accepted, since the first trim removes the least visible things.
- Software drawing on a laptop is only a stand-in for a TV.

## Rollback
Revert the pull request. Nothing is saved and no message between the board and the server changes.
