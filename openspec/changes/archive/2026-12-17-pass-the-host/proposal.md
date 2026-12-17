# Proposal

## Why

The host can already pass the role on, but only with a small "Make host" button on each player's row in Options. It is easy to miss, works on the first tap without a question, and can give the role to someone whose phone is offline. The owner asked on 2026-12-17 for passing the host in settings.

## What Changes

**Who it is for.** The host, who may want to leave early or let someone else run the game, and the player who takes over.

- **A clear row in Options, "Pass the host",** that says who is host now and what the host can do.
- **Pick a player, then confirm.** The list shows each player with their vehicle. Offline players show as offline and can't be picked.
- **The phone asks first:** "Make Ben the host? You'll lose the host buttons." Cancel changes nothing.
- **Everyone is told.** The new host's phone says they are the host and where the buttons are. The other phones and the TV say who the host is now.
- **It replaces "Make host"** on the player rows, so there is one place for it. It works while the game is paused too.

The role still passes by itself when the host is offline for 2 minutes, as today.

**Samples first.** The owner approves pictures before building.

**Out of scope:** two hosts at once, asking the new host to accept first, voting, and passing the host in the lobby.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `player-session`: how the host passes the role, and only to a connected player.

## Impact

`apps/web` (phone Options, board message) and one check in `packages/engine`. No new message and no change to saved games.

## What can go wrong

- **Failures:** the connection drops after confirming. The phone says it did not go through, and the role changes only when the server says so.
- **The chosen player goes offline while the host is choosing.** The server refuses it and the phone says they are offline.
- **Two things at once:** the host's confirm arrives after the role already passed by itself. It is refused, because they are no longer the host.
- **Pressed by mistake:** the question comes first. The new host can pass the role back.
- **Misuse and permissions:** only the host can pass the role, and the server checks this. Any other phone or the TV is refused.
- **Privacy:** who the host is was already public. Nothing else is shown.
- **Edge cases:** nobody else is connected, so the row says there is nobody to pass it to. The new host goes offline right away, so the role moves on after 2 minutes as today.
