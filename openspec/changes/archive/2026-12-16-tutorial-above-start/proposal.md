# Proposal

## Why

The Tutorial card is under Start game on the host's phone, so a group with new players can start without seeing it. Starting by accident during the tutorial also ends it at once, and it can't be played again in that game.

## What Changes

1. **A short box right above Start game** on the host's phone: "New players? Watch the 5-minute tutorial on the TV first." with Play tutorial. It asks for the language, then becomes the remote (Previous, Pause or Resume, Next, Stop).
2. **Language and tips stay below** the lobby, in "Tutorial settings".
3. **Start game asks first while the tutorial is on,** playing or paused: "Stop the tutorial and start the game?" with Keep watching and Start game. The button is white instead of yellow during that time.

The lobby of a rematch gets the same box and question.

## Decisions by the owner (2026-12-16)

- Version B from the samples, with the question included.

## Who it is for

The host, and groups with new players. Other players' phones stay as they are.

## Out of scope

- The tutorial itself, its voice and its words.
- Playing the tutorial during a game.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `game-tutorial`: where the host's controls are, and the question before starting.

## Impact

- `apps/web` only: the lobby, the rematch lobby and the tutorial card. No server or protocol change.

## What can go wrong

- **Start game pressed by accident.** It asks first while the tutorial is on.
- **The tutorial ends while the question is open.** Either answer still works: Start game starts, Keep watching goes back to the lobby.
- **Someone who is not the host.** They see neither the box nor Start game, and the server refuses both from them, as today.
- **The connection drops.** The server keeps the tutorial's place, so the box shows the right state after reconnecting, as today.
- **Small phones.** The box's text wraps beside its button, and the remote has two buttons per row.
- **Privacy.** No new data.
