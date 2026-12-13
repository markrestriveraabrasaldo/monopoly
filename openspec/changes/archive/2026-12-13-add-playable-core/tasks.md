# Tasks

## 1. Project setup

- [x] 1.1 Create the pnpm workspace with `packages/engine`, `apps/server` and `apps/web`, TypeScript, Vitest and ESLint; verify `pnpm install`, `pnpm test`, `pnpm lint` and `pnpm typecheck` all run cleanly on an empty test
- [x] 1.2 Add the Worker project with one SQLite-backed Durable Object binding and static asset serving; verify the local dev server starts and serves a placeholder page
- [x] 1.3 Fill in the Project, Stack and Commands entries in `AGENTS.md` and the `context` in `openspec/config.yaml`; verify each documented command runs as written
- [x] 1.4 Confirm the hosting free-plan request and storage allowances on the provider's live pricing page and record the figures in `design.md`; verify the figures and the date checked are written there

## 2. Board and card content (engine data)

- [x] 2.1 Define typed content: the 36-space board (4 corners, 21 district properties in 7 sets of 3, 3 transit stations, 2 utilities, 2 tax squares, 4 card squares), prices, rent tables, mortgage values, building costs, starting cash, start pay, release fee, and 8 tokens, all with original Manila-themed names, under the game title Manila Tycoon Exposed; verify a content validation test checks square count, set sizes, complete rent tables and unique names
- [x] 2.2 Write the two card decks with original text and typed effects (gain, pay, move, go to detention, keepable release card); verify a test applies every card effect once and a negative test rejects a card with an unknown effect type
- [x] 2.3 Add a content originality checklist to `docs/` stating that names, layout, card text and tokens are our own, and verify by review that no name or card text from an existing commercial board game appears in the content files

## 3. Engine: lobby and room rules (`game-room`)

- [x] 3.1 Implement the engine reducer shape with reason-coded refusals, injected time and random source; verify a test shows the same inputs produce the same outputs and that an unknown action type is refused
- [x] 3.2 Implement join with nickname and token rules and first-player-is-host; verify tests for a valid join, blank, whitespace, 17-character and case-insensitive duplicate nicknames, a taken token, and a ninth player
- [x] 3.3 Implement lobby settings and lobby moderation (rename, kick); verify tests for host success, the 90-minute default time limit, and for non-host refusal, an invalid setting value, and renaming to an invalid nickname
- [x] 3.4 Implement start and lock; verify tests for a 4-player start (turn order, starting cash), start with 1 player refused, non-host start refused, and join after start refused

## 4. Engine: turns, dice and squares (`turn-play`)

- [x] 4.1 Implement turn order, roll and movement with server-side dice; verify tests with a scripted random source for a normal roll, out-of-turn roll refused, rolling twice refused, and that the action shape has no dice field
- [x] 4.2 Implement doubles, three-doubles detention and start pay; verify tests for an extra roll after doubles, the third doubles sending to detention without start pay, and end-turn refused while a roll is owed
- [x] 4.3 Implement buy and decline; verify tests for a confirmed purchase, decline leaving the property unowned, not enough cash refused, and buying a square the player is not on refused
- [x] 4.4 Implement rent for districts, transit stations and utilities including complete-set doubling and building levels; verify tests for each rent type, no rent on mortgaged or own property, and rent above cash entering debt settlement
- [x] 4.5 Implement tax squares and card drawing with deck rotation; verify tests for tax paid, tax above cash entering debt settlement, a drawn card applied and moved to the bottom, and a client-named card being ignored
- [x] 4.6 Implement detention and its release rules; verify tests for being sent, release by doubles without an extra roll, two failed attempts, forced fee on the third, fee refused without cash, and using a release card not held refused
- [x] 4.7 Implement the turn timer's safe auto-finish and the auto-played-turn counter; verify tests for expiry before rolling, expiry on a purchase decision, timer off, the counter not resetting after a self-played turn, and a client extend request refused
- [x] 4.8 Implement host pause and resume; verify tests that actions are refused while paused, timers keep their values across a pause, and a non-host pause is refused

## 5. Engine: property management (`property-management`)

- [x] 5.1 Implement building with complete-set, even-build, cash and top-tier checks; verify tests for a valid build and for incomplete set, uneven build, someone else's property, not enough cash and above top tier
- [x] 5.2 Implement selling buildings at half cost with the even rule; verify tests for a valid sale, uneven sale refused and selling another player's building refused
- [x] 5.3 Implement mortgaging and lifting mortgages with the 10 percent rounded-up fee; verify tests for both happy paths and for buildings in the set, already mortgaged, not the owner, and not enough cash to lift

## 6. Engine: trading (`trading`)

- [x] 6.1 Implement offer creation with the current-player rule, content validation and the single-open-offer rule; verify tests for both valid directions and for neither party current, recipient out of the game, unowned items, bad cash amounts (with no balance in the refusal), built-set property, empty offer and a second offer
- [x] 6.2 Implement accept, decline, counter, withdraw and automatic cancellation at end of turn; verify tests for each response and for a third party responding, and for acceptance when an item is no longer owned
- [x] 6.3 Implement the mortgaged-property transfer fee; verify tests for the fee being charged and for refusal when the receiver cannot cover it

## 7. Engine: debt, bankruptcy and game end (`game-end`)

- [x] 7.1 Implement debt settlement and automatic payment once covered; verify tests for raising the money, roll and end-turn refused while in debt, and timer expiry liquidating in a fixed order
- [x] 7.2 Implement bankruptcy to a player and to the bank, including voluntary declaration; verify tests for asset transfer to a creditor, return to the bank, declaring when not in debt refused, and declaring for another seat refused
- [x] 7.3 Implement last-player-standing and refusal of actions after the end; verify tests for the winner being declared and a post-end action refused
- [x] 7.4 Implement the game time limit, final-turn rule, net worth and ties; verify tests for the game ending after the current turn, no clock when no limit, the net worth formula with mortgaged properties and buildings, a tie, and a client clock change refused
- [x] 7.5 Add a scripted full-game simulation that plays random legal actions for 2, 4 and 8 players until the game ends; verify it terminates within a turn budget and never produces negative cash or an invalid state

## 8. Engine: sessions and moderation (`player-session`)

- [x] 8.1 Implement connection status in state, the waiting state for a disconnected current player, and host skip; verify tests for the game waiting, skip finishing the turn safely with assets kept, play resuming on reconnect, and non-host skip refused
- [x] 8.2 Implement removing a disconnected player and kicking after 3 auto-played turns over the whole game; verify tests for removal returning properties to the bank, removal of a connected player refused, kick refused at a count of 2 and allowed at 3, the count surviving reconnect and seat transfer, and non-host requests refused
- [x] 8.3 Implement host handover (manual and after 2 minutes offline) and "Leave game" as bankruptcy to the bank; verify tests for manual handover, automatic handover to the next connected player, a returning host having no controls, a non-host taking the role refused, leaving with and without confirmation, and leaving on behalf of another seat refused

## 9. Server: room object, credentials and persistence (`game-persistence`, `game-room`, `player-session`)

- [x] 9.1 Implement room creation with separate join code, board secret and room id, and schema-validate every incoming message; verify server tests for creating a room, an unknown join code, a malformed message refused, and rate limiting of repeated bad join codes
- [x] 9.2 Implement seat secrets (hashed at rest, sent in the first socket message), reconnect, and one-time seat transfer codes; verify tests for reconnecting with state intact, an invalid secret refused, a removed player refused, transfer rotating the secret, and a reused or expired transfer code refused
- [x] 9.3 Wire the engine into the room object with snapshot-plus-journal saving in one transaction before acknowledging; verify tests that state survives an eviction or restart of the object, and that a simulated storage failure reports "try again" and broadcasts nothing
- [x] 9.4 Implement action ids for at-most-once handling; verify tests that a repeated buy and a repeated roll apply once and return the first result, and that two conflicting actions leave one applied and one refused
- [x] 9.5 Implement alarm-driven timers with gap detection, host handover timing and 24-hour expiry; verify tests using the alarm test helper for turn expiry, the game clock, a simulated outage not being charged, activity resetting the expiry, and a deleted room's links returning "no longer exists"
- [x] 9.6 Add structured logging keyed by the non-secret room id; verify a test captures logs across a join, a failed action and an error and asserts they contain no nickname, code or secret

## 10. Server: what each device may see (`state-visibility`)

- [x] 10.1 Implement the public, private-per-seat and final projections and use them for every broadcast and reply; verify tests that a seat's projection holds its own cash, that no other seat's projection and no board projection contains anyone's cash, and that final totals appear only after the game ends
- [x] 10.2 Make board connections read-only and require the board secret; verify tests that a board connection's action is refused, the join code cannot open the board view of a started game, and a wrong board secret receives no data
- [x] 10.3 Implement the public event history without secrets and trade privacy; verify tests that rent events carry amounts, completed trades carry no cash amount, an open offer reaches only its two parties, and a third party's request for it is refused
- [x] 10.4 Add a cross-room test; verify a device seated in one room cannot read or act on another room

## 11. Web client: phone view

- [x] 11.1 Build the connection layer with automatic reconnect, resubscribe and action ids retried until acknowledged; verify a client test that a dropped socket reconnects and that a retried action keeps its id
- [x] 11.2 Build the join screen (nickname, token) and lobby with host controls (settings, rename, kick, start); verify component tests for validation messages and that non-hosts see no host controls
- [x] 11.3 Build the hand: own cash, properties, held cards, and the turn actions (roll, buy or decline, end turn, release options) with the shared confirm dialog; verify component tests that actions are disabled out of turn and that buy requires confirmation
- [x] 11.4 Build property management and trade screens (build, sell, mortgage, lift, propose, respond, counter, withdraw); verify component tests for a confirmed mortgage and for an incoming offer shown only to its recipient
- [x] 11.5 Build host moderation and session screens (pause, skip, remove, kick, hand over, seat transfer QR, leave game, debt settlement, declare bankruptcy); verify component tests that the kick option appears only at 3 auto-played turns and that leave requires confirmation
- [x] 11.6 Build the end-of-game screen with winner and revealed totals; verify a component test renders joint winners for a tie

## 12. Web client: board view

- [x] 12.1 Build the board page that creates a room, stores the board secret, and shows the join QR and lobby list; verify a component test that the QR encodes the join link and never the board secret
- [x] 12.2 Build the flat game board behind a single replaceable component: squares, owners, buildings, mortgage marks, tokens, dice result, current player, timers, connection status and host marker; verify a component test renders ownership and detention from a sample public state and shows no cash anywhere
- [x] 12.3 Build the public event history, paused and waiting banners, final-turn notice and the results screen; verify a component test that a completed trade shows properties but no cash amount

## 13. Integration

- [x] 13.1 Add a browser end-to-end test with one board and three phones that joins by link, starts, plays several turns including a purchase, rent and a trade, refreshes the board, reconnects a phone and reaches a time-limit result; verify it passes locally with tracing off
- [x] 13.2 Add an end-to-end negative pass: join after start, out-of-turn roll, double-tap buy, a ninth player and a non-host pause; verify each is refused with its message
- [x] 13.3 Deploy to a preview environment and play one full game with real phones on shared Wi-Fi; verify the game completes and record any defects as beads issues
- [x] 13.4 Run `openspec validate add-playable-core --strict`, the full test suite and lint; verify all pass and paste the real output into the pull request

## 14. Rejoin without a host QR (added after the first play test)

- [x] 14.1 Update the specs, design and proposal for rejoin requests approved by the host
- [x] 14.2 Server: after the start, admit join-link devices as joiners that see only disconnected nicknames; store rejoin requests with a 2-minute expiry, show them to the host, and seat the device on Allow with a rotated secret; verify server tests for allow, deny, a connected seat, expiry, a non-host answer and no game data before approval
- [x] 14.3 Web: keep the join QR on the board during the game, add the phone's pick-your-name screen and the host's Allow or Deny prompt, and show "can't reach the game" after repeated failed connections; verify component tests
- [x] 14.4 Extend the browser test: a phone loses its saved seat, rescans the board's QR, and the host allows it back in

## Workflow follow-up

- Tick the boxes above at the end from the beads record, as described in `AGENTS.md`.
- Archive the change after the code is merged and reviewed.
