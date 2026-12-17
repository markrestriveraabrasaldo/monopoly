# Proposal

## Why

On the host's phone, Options is long and starts with the largest buttons for the rarest action: ending the game. The help button is in Taglish while the page is in English, and help is only in Options, not where players get stuck.

## What Changes

**Who it is for.** Every player, and mostly the host. No role gains or loses a permission.

- **Order for the host:** help, pause, sound and music, players, then leaving and starting over at the bottom.
- **Start over is one small row** that opens the two choices, each with its own question as today.
- **One language at a time:** help and its button follow the language chosen in the lobby, English unless the host changes it. Today help starts in Taglish when nobody chose. Each player can still switch.
- **"How does this work?" links** on Presinto, Properties, Trade and Rent to pay open the matching topic.
- **Declare bankruptcy** can also be reached from Rent to pay when nothing is left to sell or mortgage.

**Samples first.** The owner approves pictures before building.

**Out of scope:** translating the whole game, new topics, and new voice lines.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `phone-presentation`: the order of Options, and bankruptcy from Rent to pay.
- `in-game-help`: links where they are needed, and the language help starts in.

## Impact

`apps/web` only (phone Session, help, links on Hand, Manage and Trade). It comes after the Hand, Trade and Properties changes because it adds links to those pages.

## What can go wrong

- **Failures:** help works without a connection, as today.
- **Pressed by mistake:** starting over and bankruptcy always ask first. Moving them down makes a slip less likely.
- **Bad input and misuse:** nothing new is sent.
- **Permissions:** only the host sees host controls. The server still refuses everyone else.
- **Privacy:** help uses made-up examples only.
- **Edge cases:** a player who already chose a language keeps it. The turn starts while a topic opened from a link is being read: the phone says so and goes back to where the player was. The host role passes on while Options is open.
