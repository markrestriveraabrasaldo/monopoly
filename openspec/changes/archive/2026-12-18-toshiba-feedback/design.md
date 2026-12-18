# Design

## Weak screens

`FrameMonitor` already judges frames only during motion, in 2-second checks, and reports after three slow checks in a row. It gets two limits: `TRIM_FRAME_MS = 25` and `SLOW_FRAME_MS = 40`. On Full, three checks over 25 ms trim the extras; on a trimmed board, three checks over 40 ms switch to Simple, as today. A hand choice of Full still stops both. The trimmed class also stops `.turn-ring` and `.token.current` animations.

## Clocks

`useCountdown` moves from `BoardApp` into the clock component, so its twice-a-second state change redraws only the numbers. The turn tick sound and the red "soon" state are worked out inside that component and passed up only when they change.

## Rent coins

The owner's glow and the payer's colour flash become an overlay element per card animated with opacity only, and the coin's drop shadow is drawn into the coin picture instead of a CSS filter. The pictures look the same; a test compares them.

## Songs

`onError` with code 5 after the song has played: `loadVideoById` / `seekTo` at the second it stopped, once per song. Other codes skip as today. Each skip, and each song that ends much earlier than its length, is added to a list (title, second, reason) shown in the board's Settings.

## Short of cash

Engine:
- `owe()` takes the state. When the player on turn gets their first debt of the turn and the turn timer is on, `turnRemainingMs += DEBT_EXTRA_MS (60 s)` and `turn.extraGiven = true`.
- `raisePlan(properties, cash, amount, id)` returns the same steps `liquidate` takes (sell highest building first, then mortgage lowest place) and whether it covers the debt. `liquidate` uses it, so the preview and the action never differ.
- New action `raiseForMe`: only the debtor, only with a debt, refused with `not_enough_to_raise` when the plan does not cover it. It applies the plan and pays.

Phone: Rent to pay shows the turn clock box (when the timer runs and it is the player's turn), the button, and a preview dialog built from `raisePlan`. TV: the centre line says the time left.

## Six players

`MAX_PLAYERS = 6`. A saved game with more players still loads and plays, because only `join` and `start` check the limit. The QR page and phone join use the constant. Board layouts for 7 and 8 stay in the code for such games.
