# game-animation Delta

## ADDED Requirements

### Requirement: Light to draw
An effect that repeats for as long as a player is thinking SHALL be drawn without repainting cards, squares or vehicles on every frame. Making an effect lighter SHALL NOT change its approved look.

#### Scenario: Waiting for a player
- **WHEN** a player takes their time on their turn at Full motion
- **THEN** their card still glows and their vehicle still idles as approved, using at most half the processor work of the board before this change on the same machine

#### Scenario: A heavy effect is added later
- **WHEN** someone adds an endless effect that repaints on every frame
- **THEN** an automatic check fails and names it

### Requirement: Trimmed extras on a slow screen
Before a slow board switches to Simple it SHALL first stay on Full with small extras reduced: fewer confetti pieces and sparks, no exhaust puffs, no flag sway and a steady glow. Dice, travelling vehicles, coins, the tow truck, trades and the winner's parade SHALL still play.

#### Scenario: First sign of a slow screen
- **WHEN** the board stays slow for three checks in a row on Full
- **THEN** the extras are trimmed, every main animation still plays, and Settings still says Full

#### Scenario: Celebration on a trimmed board
- **WHEN** the game ends while extras are trimmed
- **THEN** the sign, parade, confetti and podium all appear, with fewer confetti pieces and sparks

#### Scenario: One hiccup
- **WHEN** a single long pause interrupts otherwise smooth motion
- **THEN** nothing is trimmed and the motion does not change

#### Scenario: Screen asleep or just loaded
- **WHEN** frames are missed because the board was hidden, asleep, paused or still loading
- **THEN** they are not counted as slowness

## MODIFIED Requirements

### Requirement: Simple and off modes
The board SHALL offer three motion levels. Full SHALL play every effect. Simple SHALL keep signs, strips, plates, badge flips, placard changes, the turn ring and the nudge, without travel, parades, smoke, confetti or fireworks. Off, or a reduce-motion device, SHALL show changes at once or with a plain fade, always stating results in words. A board that stays slow even with its extras trimmed SHALL switch to Simple and say so. Nothing SHALL flash over 3 times a second.

#### Scenario: Animations off
- **WHEN** motion is Off and a player rolls
- **THEN** the dice values and the token's new square appear at once with no movement

#### Scenario: Winner with motion off
- **WHEN** motion is Off and the game ends
- **THEN** the plate, reason and results appear at once with no parade, confetti or fireworks

#### Scenario: Simple bankruptcy
- **WHEN** motion is Simple and a player goes bankrupt
- **THEN** the strip, badge changes and grey placard show, and no tow truck or smoke plays

#### Scenario: Reduce-motion device
- **WHEN** the board runs on a device set to reduce motion
- **THEN** tokens do not travel square by square and nothing shakes, bounces or idles

#### Scenario: Slow screen
- **WHEN** the board is still slow for three checks in a row after its extras were trimmed
- **THEN** the board switches to Simple, says this screen was struggling and that Full can be chosen again in Settings, and the game remains playable

#### Scenario: Full chosen by hand
- **WHEN** the host or the board chooses Full after the board reduced its motion
- **THEN** Full plays with every extra and the board does not reduce it again until it is reloaded

#### Scenario: Paused game
- **WHEN** the host pauses the game
- **THEN** no animation keeps repeating while it is paused
