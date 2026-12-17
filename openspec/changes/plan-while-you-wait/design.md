# Design

## Context

Trades between two waiting players are already held in `GameState.agreed` and made as the turn ends, with a scene on the board that the next player's clock and phone wait for. Plans follow the same path.

## Decisions

- **State:** `GameState.plans` is one list of `{ id, player, kind, square }` in the order made. `GameState.missedPlans` holds what was skipped as the last turn ended. Both are optional, so saved games need no change, and only the player's own private view has them.
- **Actions:** `plan` (kind, square) and `takeBackPlan` (id). Building and mortgaging need a confirmation, as on the player's turn.
- **One set of rules:** the checks of build, sell, mortgage and lift move to one function. The player's turn, the check when a plan is made and the moment a plan happens all use it. A new plan is checked on a copy of the game in which the earlier plans have happened, so a mortgage can pay for houses.
- **No back and forth:** a plan that undoes another one on the same place (a house and its sale, a mortgage and lifting it) is refused; taking the first one back does the same for free.
- **Promised things:** a place in an agreed trade can't be planned, nor a house in its colour. Promised cash doesn't count when a plan is made.
- **Events:** the same `built`, `soldBuilding`, `mortgaged` and `unmortgaged` events, marked `planned`, so history works as it is. The board puts them in one `moves` step.
- **Waiting:** `clocks.holdMs` adds five seconds for the sign, and a little more for each player above four.
- **Server:** the two actions are in the server's list of accepted messages, which now fails to compile if it misses one of the engine's actions. The protocol version goes up, so a screen still on the old page reloads.

## Risks

Accepted: each turn change with plans takes about five seconds longer. Simulating the plans copies the game state on each plan, which is small.
