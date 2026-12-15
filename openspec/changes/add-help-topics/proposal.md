# Proposal

## Why

The voice tutorial plays once, on the TV, before the game. Players get stuck later, in the middle of a game, on the same few rules: what doubles do, how to leave Presinto, what a mortgage costs. The owner asked for a place in Options where a player can look up one confusing rule at a time, without introductions or the basics.

## What Changes

- Options gets a **Paano 'to?** button, first on the page, for every player. It opens a list of nine topics.
- Each topic is one short page with steps, real amounts and small drawings. It opens only on that player's phone. The game and the TV carry on.
- Topics are in friendly Taglish or English, chosen at the top of the list. The phone remembers the choice.
- A **Listen** button plays the matching tutorial recordings on that phone.
- **The screens copy the pictures the owner approved, exactly.** They are in [approved-design/](approved-design/), with the page they were made from.

| # | Topic | What it answers | Listen plays |
| --- | --- | --- | --- |
| 1 | Doubles | when you roll again, and when you go to Presinto | `turn-2` |
| 2 | Presinto | the three ways out | `special-3`, `special-4` |
| 3 | Kumpletong kulay at bahay | when rent doubles, and how to build | `property-3` |
| 4 | Train at utility | how their rent is worked out | `property-4` |
| 5 | Kulang sa renta | what to do, and when you are bankrupt | `money-1`, `money-4`, `money-3` |
| 6 | Sangla | what a mortgage gives, costs and stops | `money-2`, `trade-3` |
| 7 | Ang bangko | when the bank pays you, and when you pay it | one new line, `help-bank` |
| 8 | Trade | when you can trade, and with whom | `trade-1`, `trade-2` |
| 9 | Pag naubos ang oras | how the winner is chosen | `end-1`, `end-2` |

## Who it is for

Every player in a running game, host or not. It shows general rules only, so no role gains or loses any permission.

## Out of scope

- The welcome, the phone tour, rolling, buying, Suerte and Tsismis, the fees as their own topic, and Luneta Rest Stop.
- Showing a topic on the TV, or opening one on another player's phone.
- Any change to the rules of the game.
- Help in the lobby, where the tutorial already is.

## Capabilities

### New Capabilities

- `in-game-help`: rule topics a player can open from Options during a game.

### Modified Capabilities

None.

## Impact

- `apps/web`: the Options page, a new help page and its text, styles, and playing a recording on a phone.
- `tools/tutorial-voice`: also makes the new line. It is about 400 characters for both languages.
- No change to the engine, the server or the protocol.
- **Depends on PR 21** (voice tutorial) for the recordings and the Taglish script. It is built on top of that branch, and PR 21 merges first.
- **PR 22** (28 places) adds a fourth station. The amounts are read from the game's own content, so the fourth row appears by itself.

## What can go wrong

- **The help says something the game does not do.** Amounts come from the game's content, not typed text, and tests check each topic's examples against the rules engine.
- **It becomes the player's turn while they read.** The phone buzzes and pulses as it does today, the turn clock stays visible, and a line says it is their turn with a button to Hand.
- **A recording is missing or does not load.** Without a recording the Listen button is not shown. If loading fails, the page says so and the text is still there.
- **Voice from several phones at once.** Each plays only after that player taps Listen, and it stops when they leave the page. Accepted: players in one room may talk over it, as with any phone sound.
- **The phone loses its connection.** The topics are part of the app, so they can still be read.
- **Misuse.** Opening help sends nothing to the server, so it cannot slow the game or be used to disturb others.
- **Permissions and privacy.** The pages use made-up examples, never a player's cash or places. Nobody is told who opened what. Only the language choice is saved, on the phone itself.
- **Very small phones and long words.** The pages scroll, and are checked at 320 pixels wide.

## Open risks

- The nine pages are text only in Taglish where the last 17 tutorial lines are not recorded yet, and Ang bangko is text only until its line is recorded. Both wait for ElevenLabs credits.
