# Proposal

## Why

The owner opens the game in each TV's own browser, and most of the TVs he tried dropped to Simple motion, so players never saw the approved animations. He wants to keep every animation and have them run lighter. He does not know the TV models.

Measured locally on 2026-12-15 (1920 by 1080, 4 players, software drawing, total browser processor use; not a real TV):

| Board | While a player thinks | Roll and 11-square walk |
| --- | --- | --- |
| As it is now | 54 to 63% of one core | 56 to 65% |
| Card glow and vehicle outline drawn a cheaper way | 29% | 32 to 33% |
| Constant effects stopped | 1% | not measured |

The board also gives up quickly: two seconds averaging under 25 frames a second, even from a single hiccup, switches it to Simple, and it never switches back by itself.

## What Changes

**Who it is for.** Everyone watching the board, above all in a TV's own browser. The host and the board keep the same Full, Simple and Off choice. No new roles.

- **Same look, less work.** The glow on the current player's card and the sticker outline around vehicles are redrawn so the browser no longer repaints them on every frame. The approved look, sizes, colours and timings do not change.
- **Fairer judging.** The board ignores one-off hiccups and the first moments after loading, and must stay slow for several checks in a row before it changes anything.
- **Trim before Simple.** A slow board first drops small extras: fewer confetti pieces and fireworks, no exhaust puffs or flag sway, and a steady glow. Dice, vehicles travelling, coins, the tow truck, the trade and the parade all stay. Only if it is still slow does it switch to Simple.
- **Screen check.** A panel in the board's Settings shows the browser and its version, the screen size, how smoothly animations are running, the current motion and why it changed, with a button to run a short test. The owner can photograph it on each TV. Nothing is sent anywhere.
- **Tried on real TVs.** The change is done only after the owner has tried it on at least one of his TVs.

**Out of scope:** new animations, changing the approved designs, support for TV browsers too old to lay out the board at all (Screen check will tell us if any are), and phone animations.

## Capabilities

### New Capabilities
- `screen-check`: what the board tells its owner about how well a screen is coping.

### Modified Capabilities
- `game-animation`: when and how a slow board reduces its motion.

## What can go wrong

**Failures**
- *A TV is still too slow after all this.* It ends on Simple, as today, and the game stays playable. Screen check says why.
- *The lighter drawing looks different.* Each changed effect is compared side by side with the current board before the owner sees it.
- *A TV browser lacks something the check uses.* That line says "not available" and the rest still shows.

**Bad input**
- None: the panel takes no input beyond its buttons.

**Misuse and abuse**
- Pressing Run test again and again: one test runs at a time, and it never starts over a moment that is playing.

**Permissions**
- Screen check is only on the board's own Settings. Phones cannot open it or run it. Who may change motion is unchanged.

**User privacy**
- The panel shows facts about the browser only: no names, cash, room links or codes, so a photo of it is safe to share. It is not sent to the server or saved.

**Edge cases**
- *The tab is hidden or the TV sleeps:* those gaps are not counted as slowness.
- *The game is paused:* nothing is measured.
- *The host picks Full after the board reduced itself:* the choice is kept, and the board does not reduce itself again until it is reloaded.
- *A board reload:* judging starts again from the chosen motion.
- *Eight players:* measured as well as four, since every vehicle and card adds work.

## Open questions
- How slow the owner's TVs really are. The limits below are starting values, to be adjusted from the first Screen check photos.
