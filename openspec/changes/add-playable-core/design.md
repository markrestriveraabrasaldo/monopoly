# Design

## Context

The repo holds only workflow files; there is no code and no chosen stack. See `proposal.md` for motivation and scope and `specs/` for required behaviour. Constraints that shape the approach:

- The server must be the only authority (dice, rules, secret cash), so a phone can never cheat by editing its own page.
- Hosting must be free for a prototype and must keep live connections to about 9 devices per room.
- The game must be original: its own board layout, names, card text and tokens. Content must be easy to re-theme later.
- The look-and-feel change comes next, so rendering must be replaceable without touching rules.
- Several people and agents may work in parallel, so the pieces need clean seams.

## Goals / Non-Goals

**Goals:**
- A pure, deterministic rules engine that can be tested without a network or a browser.
- One small stateful server unit per room that serialises actions, saves after each one, and sends each device only what it may see.
- A thin web client with two views (board, phone) driven entirely by server state.
- Board and card content as data files, separate from rules code.

**Non-Goals:**
- Art, 3D, animation, sound.
- Scaling beyond hobby use, matchmaking, accounts, remote-play polish.
- Balancing prices and rents to perfection; first values only need to make a complete game possible.

## Decisions

### 1. TypeScript monorepo with three packages
`packages/engine` (rules, no I/O), `apps/server` (realtime room server), `apps/web` (board and phone views). pnpm workspaces, Vitest for tests, ESLint and `tsc --noEmit` for lint and type checks.

- Why: one language end to end lets the client share the engine's types and action shapes; the engine can be unit-tested in milliseconds.
- Alternatives: a single app with rules mixed into the server (hard to test, hard to parallelise); a different server language (no type sharing).

### 2. Cloudflare Workers with one SQLite-backed Durable Object per room
Each room is one Durable Object addressed by a room id. It accepts WebSocket connections using the hibernation API, keeps the room's state in its built-in SQLite storage, and uses its alarm for timers and expiry. The Worker also serves the built web client as static assets.

- Why: a Durable Object processes one event at a time, which gives the "apply actions one at a time in arrival order" guarantee for free; storage is transactional and local to the room; hibernation keeps idle rooms cheap; the free plan includes SQLite-backed Durable Objects. Deleting a room is deleting that object's storage.
- Alternatives: Firebase or Supabase realtime databases (rules would have to live in security rules or extra functions, and hiding cash per player is awkward; Supabase free projects pause when idle); a server on the board laptop over local Wi-Fi (free, but blocks remote play later and is fragile on some networks); a classic Node server on a free host (sleeps, loses in-memory state).
- Free-plan allowances, checked on the provider's live pricing page (last updated 11 Dec 2026) on 13 Dec 2026: 100,000 requests a day (incoming WebSocket messages count at 20:1, alarms count), 13,000 GB-s of duration a day, 5 million rows read and 100,000 rows written a day, 5 GB stored in total; daily limits reset at 00:00 UTC and operations fail with an error once a limit is hit. Rows written is the tightest limit, so each accepted action writes 2 rows (snapshot upsert and one journal row that also carries its public events) and the clock tick runs every 10 seconds only while a game is running. That is roughly 7,000 rows for a 90-minute game, or about 14 games a day on the free plan.

### 3. Engine as a reducer: `(state, action, context) -> { state, events }` or a refusal
`context` carries the acting seat, the server time, and a random source. The engine never reads a clock or generates randomness itself. Every refusal has a machine-readable reason code.

- Why: makes every spec scenario a plain unit test with a scripted dice sequence; makes "client-supplied dice are ignored" structural, because actions have no dice field.
- Alternatives: object-oriented game classes with internal state (harder to snapshot, save and compare).

### 4. Save a snapshot plus an action journal per action
After each accepted action the room object writes, in one transaction: the new state snapshot, the action id with its result, and the public events. The acknowledgement and broadcasts are sent only after the write. On wake-up or restart the object loads the snapshot.

- Why: satisfies "save before telling anyone it succeeded"; the stored action ids give idempotency (a repeat returns the stored result); the event rows are the public history.
- Alternatives: event sourcing with replay only (more to get wrong for no benefit at this size).

### 5. Per-audience projections
The room object never broadcasts raw state. A projection function builds three shapes: `public` (board and everyone), `private(seat)` (that seat's cash, held cards, open offer it is party to, host-only items), and `final` (after the game ends, cash and net worth for all). The board connection only ever receives `public`. Refusal messages are generated from reason codes and never include other players' numbers.

- Why: one choke point for the secret-cash rule, testable by asserting that no projection for seat A or the board contains seat B's cash.
- Alternatives: filtering on the client (not a protection at all).

### 6. Credentials: three kinds of secret, none in query strings or logs
- **Join code**: long random value in the QR link's path, valid for taking a seat only while the room is in the lobby. Failed lookups are rate-limited per client address.
- **Board secret**: separate random value kept by the board device (in the URL fragment and local storage); needed to open the board view. Never in the QR.
- **Seat secret**: random value issued when a seat is taken, kept in the phone's local storage, sent in the first WebSocket message rather than the URL. Only a hash is stored server-side.
- **Seat transfer code**: one-time, 2-minute value shown as a QR on the host's phone, carried in the URL fragment; using it rotates the seat secret.
- **Rejoin request** (added after a play test, so a player on a new phone does not need the host to make a QR): after the start, the join link admits a device as a "joiner" that sees only the nicknames of disconnected players. It can ask for one of those seats; the request is stored with a 2-minute expiry and shown on the host's phone. Allow rotates the seat secret and seats the device, exactly like a transfer code; Deny or expiry leaves the seat alone. Requests are limited to one per device at a time, and the board keeps showing the join QR during the game.
- Logging records a short non-secret room identifier and reason codes only.
- Alternatives: accounts or magic links (ruled out: no personal data); a short typed room code (guessable, and nobody needs to type it because joining is by QR).

### 7. Timers as stored remaining time, driven by the room alarm
The turn timer and game clock are stored as "remaining milliseconds" plus "running since". They are recomputed on every action and on a periodic alarm tick while a game is active. If the gap between two ticks is much larger than the tick interval, the room was not running (outage or eviction without a wake-up), and the gap is not charged to either clock. Pausing and a disconnected current player stop the turn timer the same way. The same alarm handles the 2-minute host handover and the 24-hour expiry (reset on every player action).

- Why: meets "clocks ignore outages" without trusting client clocks.
- Trade-off: clocks are accurate to about one tick (a few seconds), which is fine for a 90-second turn.

### 8. Original board and content as data
The board is a 36-space loop (9 per side), which is our own layout: 4 corners (start, detention, a rest square, send-to-detention), 21 district properties in 7 colour sets of 3, 3 transit stations, 2 utilities, 2 tax squares and 4 card squares (2 per deck). Names come from Metro Manila neighbourhoods and transit; tokens are local vehicles; the two decks have our own names and original card text; currency is play pesos. All of it lives in `packages/engine/content/` as typed data validated at build time (square count, set sizes, every property has a full rent table, decks non-empty).

- Why: keeps the game original, lets the look-and-feel change and any re-theme swap data without touching rules, and gives a single place to tune numbers.
- Building supply is unlimited in this change (no house shortage rule), recorded as a simplification.

### 9. Web client: React single-page app with a board route and a play route
State comes only from server projections over one WebSocket with automatic reconnect and resubscribe. Every action is sent with a client-generated action id and retried with the same id until acknowledged. Irreversible actions go through one shared confirm dialog. Board rendering is isolated behind a single component so the next change can replace it. The QR is generated in the browser.

- Alternatives: server-rendered pages with polling (laggy, more requests); a native app (out of scope).

### 10. How each "What can go wrong" item is handled

| Item from the proposal | Handling |
| --- | --- |
| Board refresh or close | Board secret plus snapshot (decisions 4, 6) |
| Server restart or outage | Snapshot per action, client auto-reconnect, gap-aware clocks (4, 7, 9) |
| Double taps and retries | Action ids stored with results (4, 9) |
| Player phone drops | Connection status in public state; engine "waiting" state with host skip or remove |
| Host phone drops | Alarm-driven handover after 2 minutes (7) |
| Hosting limit exceeded | Accepted risk; actions fail visibly, saved state is intact (2) |
| Bad nicknames, tokens, settings | Validated in the engine's lobby actions with reason codes |
| Out-of-turn, unaffordable, malformed actions | Engine refusals; schema validation of every incoming message at the server edge |
| Client-chosen dice or cards | Not expressible in the action shapes (3) |
| Guessing join links | Long codes and rate limiting (6) |
| QR photo after start | Join code only valid in lobby (6) |
| Trade spam | Single open offer enforced by the engine |
| Stalling | Turn timer auto-play (7) |
| Host kicking a rival | Engine checks connection status or the whole-game auto-played counter (3 or more, never reset, stored in game state so it survives reconnects and seat transfers); residual host misuse accepted |
| Kingmaking | Accepted by design |
| Acting for another seat | Seat is taken from the authenticated connection, never from the message body (6) |
| Board changing the game | Board connections are read-only at the server edge |
| Cash leaking | Projections and reason-code messages (5); estimation from public events accepted |
| Secrets in logs or URLs | Fragment or message body only, hashed at rest, structured logging (6) |
| Data retention | Alarm-driven deletion of the room object's storage after 24 idle hours (7) |
| Simultaneous actions | Single-threaded room object (2) |
| Everyone disconnects | Room waits; expiry applies |
| One player left | Engine end-of-game check after every removal, leave or bankruptcy |

### 11. Local-only test hooks for the browser tests

The end-to-end test must reach a time-limit result and land on known squares, which real dice and a 30-minute clock don't allow. The Worker has two hooks, `POST /api/test/rooms/<id>/advance` (moves the room clock forward in 10-second ticks) and `POST /api/test/rooms/<id>/dice` (sets the next dice faces). Both answer 404 unless the `TEST_HOOKS` variable is `1`, which only the Playwright web server command sets (`wrangler dev --var TEST_HOOKS:1`). It is not in `wrangler.jsonc`, so no deployed environment has it, and a server test checks the 404.

## Risks / Trade-offs

- [Provider lock-in to one hosting platform] → The engine has no platform code; only `apps/server` would need rewriting.
- [Free plan limits change or are lower than expected] → Verify on the live pricing page before the first deploy; the paid entry tier is low-cost if ever needed.
- [Clock accuracy of a few seconds] → Accepted; shown countdowns are corrected on every server message.
- [The rules surface is large for one change] → Tasks are grouped so each group is independently testable and can be picked up by different people; the engine groups do not depend on server or client work.
- [First-pass prices and rents may make games drag or end too fast] → A scripted full-game simulation test checks that games terminate; tuning is data-only and can follow play-tests.
- [No auctions means declined properties can stay unowned for long] → Accepted in the proposal; the extras change adds auctions.
- [Seat secret in local storage is lost if a player clears browser data] → The player scans the board's QR and asks to rejoin; the host allows it. A host-issued transfer code still works too.

## Migration Plan

Nothing to migrate. Deploy is a single publish of the Worker with its static assets to a preview environment; rollback is redeploying the previous version. Rooms in progress during a deploy resume from their snapshots; if a deploy changes the state shape, a stored schema version causes older rooms to end with a "this game was created with an older version" message rather than load incorrectly.

## Open Questions

- Names of the two decks and corner squares (data-only, does not affect specs or tasks). The game name is settled: Manila Tycoon Exposed.
- Exact starting cash, prices and rents (data-only, tuned after play-tests).
