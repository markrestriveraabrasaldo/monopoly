# Proposal

## Why

Join and the lobby are the first pages every player sees, and they show coloured dots where the game has drawn vehicles. The host must scroll past music to reach Start game, and nothing explains what the two time settings do.

## What Changes

**Who it is for.** Players joining, and the host setting up. No role gains or loses a permission.

- **Join:** pick your vehicle from its drawing, see which are taken, and read one line on what happens next.
- **Lobby:** every player shows with their vehicle, as on the TV, and a new player drives in.
- **The host's order:** players, game settings, the tutorial box, Start game, then music and tutorial settings. The tutorial box stays right above Start game, as approved.
- **Each setting has one line** that says what it does.

**Samples first.** The owner approves pictures before building.

**Out of scope:** new settings (auctions bring their own), the TV join page, and the rematch pages.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `phone-presentation`: the join page and the lobby.
- `game-room`: settings explain themselves.

## Impact

`apps/web` only (phone join and Lobby).

## What can go wrong

- **Failures:** the connection drops while joining. The name and vehicle stay filled in, as today.
- **Two players pick the same vehicle.** The server gives it to the first, and the other sees it become taken and picks again, as today.
- **Bad input:** name rules are unchanged, and the message stays beside the field.
- **Misuse:** many joins in a row. Each vehicle drives in once, and several at once arrive together.
- **Permissions:** only the host sees controls that can be used. Guests see the settings as text.
- **Privacy:** nothing new is shown or stored.
- **Edge cases:** eight players with 16-character names on a 320 pixel phone, and a phone held sideways.
