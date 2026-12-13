# Proposal

## Why

Friends in one room want to play a property-trading board game without a physical box: one shared screen is the board and each player's phone is their private hand. Nothing exists in this repo yet, so this change delivers the smallest version that lets 2 to 8 people finish a whole game. The game is called **Manila Tycoon Exposed**: an original game in the genre with a Manila-inspired theme; it does not reuse any existing board game's name, board layout, property names, card text, tokens or art.

## Who it is for

- **Player**: anyone in the room with a phone browser. Joins by scanning a QR, picks a nickname and a token, and plays from their phone.
- **Host**: the first player to join. Plays like everyone else and also starts, pauses and moderates the game.
- **Board screen**: the device (TV or laptop browser) that opened the room. It only displays public information and has no controls over the game.

There are no accounts, no admins and no operator powers over other people's rooms.

## What Changes

- A room is created when the board page is opened; it shows a QR that phones scan to join a lobby.
- Lobby: nickname (1 to 16 characters, unique in the room) and token pick, 2 to 8 players, host can rename or kick, host sets the turn timer and the game time limit, host starts the game and the room locks.
- Full turn loop decided by the server: roll, move, collect pay at the start square, buy unowned property, pay rent, tax squares, two card decks, and a detention square with its release rules.
- Property management: colour sets, even building of houses up to a top-tier building, mortgages.
- Trading between players, limited to trades that involve the player whose turn it is.
- Game end: bankruptcy (last player standing) or a host-chosen time limit (richest by net worth). The limit defaults to 90 minutes, about the length of a typical game in this genre, and the host can change it or turn it off.
- Private hands: each phone sees only its own cash; the board shows properties and a public event history.
- Sessions: reconnect to your own seat, host-issued seat transfer to a new device, rejoining from the board's QR on a new device with host approval, automatic host handover, a turn timer that auto-plays a stalled turn, host moderation of disconnected or repeatedly idle players, and a "Leave game" action.
- Persistence: the game is saved after every action, survives board refresh and server restart, counts each tap once, and is deleted after 24 hours of inactivity.
- Visuals in this change are deliberately flat (plain board, coloured tokens, numeric dice).

### Out of scope

- Illustrated board, 3D tokens, dice physics, animation and sound (next change: look and feel).
- Auctions for declined properties, house rules, remote play, spectators, accounts and an installable app (later change: extras).
- Real money, purchases, ads, analytics that identify a person.
- Undo of any game action.

## Capabilities

### New Capabilities

- `game-room`: creating a room, the QR join link, the lobby and its settings, starting and locking the room, and room expiry.
- `player-session`: seats, reconnecting, seat transfer to a new device, the host role and its handover, moderation of disconnected or idle players, and leaving.
- `turn-play`: turn order, server-decided dice, movement, square effects (start pay, purchase, rent, tax, cards, detention), the turn timer and host pause.
- `property-management`: colour sets, building and selling buildings, mortgaging and lifting mortgages.
- `trading`: proposing, countering, accepting and declining trades and the rules on what may be traded.
- `game-end`: debt settlement and bankruptcy, the game time limit, net worth and declaring a winner.
- `state-visibility`: what each phone and the board screen may see, including secret cash and the public event history.
- `game-persistence`: saving after every action, resuming after refresh or restart, counting each action once, and data deletion.

### Modified Capabilities

None. There are no existing specs.

## What can go wrong

**Failures**
- Board tab refreshed or closed: the board link reopens the same game from saved state (`game-persistence`).
- Server restart or brief outage: state is saved after every action; phones reconnect automatically; the turn timer and game clock do not count the outage (`game-persistence`, `turn-play`).
- Laggy network and double taps: every action carries an id and is applied at most once (`game-persistence`).
- A player's phone drops: the game waits and the host chooses to skip the turn, keep waiting or remove the player; nothing is lost until removal (`player-session`).
- The host's phone drops: after 2 minutes the host role passes to the next connected player (`player-session`).
- Free hosting limit exceeded: new actions fail with a visible "try again" message and saved games are untouched. Accepted risk for a prototype; limits are confirmed in design.

**Bad input**
- Blank, too long or duplicate nicknames and taken tokens are refused with a message (`game-room`).
- Malformed, out-of-turn or unaffordable actions are refused and change nothing (`turn-play`, `property-management`, `trading`).
- Dice values sent by a phone are ignored; only the server rolls (`turn-play`).

**Misuse and abuse**
- Guessing join links: the link carries a long random code and repeated bad attempts are slowed (`game-room`).
- Joining from a photo of the QR after the start: refused, the room is locked (`game-room`).
- Trade spam: one open offer at a time (`trading`).
- Stalling: a 90-second turn timer finishes the turn safely (`turn-play`).
- Host kicking a rival: a connected player can only be kicked after 3 auto-played turns over the whole game, a count that never resets (`player-session`). A host can still pause or remove a disconnected player unfairly; accepted for a friends game.
- Kingmaking through lopsided trades: allowed on purpose.

**Permissions**
- Only the player whose turn it is can roll, buy or end the turn; only an owner can build, mortgage or offer their property.
- Only the host can start, pause, skip, rename, kick or remove.
- The board screen cannot change the game.
- Nobody can take another player's seat without that seat's secret, a host-issued transfer, or the host allowing a rejoin request for a disconnected seat.

**User privacy**
- The only personal data is a nickname. No email, phone number, location or account.
- Cash is sent only to its owner's phone, never to the board or other phones. Accepted risk: public rent and purchase events let a careful player estimate balances, as at a real table.
- Join codes, seat secrets and nicknames are never written to logs or put in query strings.
- Everything is deleted with the room after 24 hours of inactivity.

**Edge cases**
- Fewer than 2 or more than 8 players: start refused, ninth join refused.
- Two actions at the same moment: the server applies them one at a time in arrival order; the loser gets a refusal.
- Everyone disconnects: the game waits and expires after 24 hours.
- Only one player left after removals or leaving: that player wins.
- A player quits mid-game: counts as bankruptcy to the bank.

## Grill decision log

A /grill session was run on 2026-12-13. Its decisions are reflected above and in the specs. Open risks it left:

- No auctions in this change: a declined property stays unowned, which differs from tournament rules. Accepted until the extras change.
- Cash can be estimated from public events. Accepted.
- Kingmaking by lopsided trades is allowed on purpose.
- Host misuse of pause and removal of disconnected players. Accepted for a friends game.
- Free hosting allowance must be confirmed on the provider's live pricing page before deployment.
- Remote play is deferred; the server-side design keeps it possible.
- Confirmed by the product owner on 2026-12-13 after the session: the name is Manila Tycoon Exposed; the kick rule counts 3 auto-played turns over the whole game and never resets; the host picks the time limit, which defaults to 90 minutes.
- A player who was idle early and active since can still be kicked at their third auto-played turn. Accepted: this is the rule as chosen.

## Impact

- New code only: a rules engine, a realtime game server, and a web client with a board view and a phone view. No existing code or specs are affected.
- New external dependency: a hosting provider for the realtime server and saved games (see design).
- `AGENTS.md` and `openspec/config.yaml` get their "TBD" project, stack and command entries filled in.
