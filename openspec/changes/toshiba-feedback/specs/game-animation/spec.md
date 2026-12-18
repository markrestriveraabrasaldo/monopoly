# game-animation Specification Delta

## MODIFIED Requirements

### Requirement: Plans between turns
When plans happen as a turn ends, the board SHALL show one sign with the words "Between turns" and "MGA NAGANAP!" (Taglish for "what happened") and one line for each player saying what they built, sold, mortgaged or lifted, after any trades between turns and before the next turn's sign. The sign SHALL NOT show cash. The next player SHALL NOT be able to roll before it is over, and their turn clock SHALL start after it. Phones SHALL say that players built, sold or mortgaged while they waited.

#### Scenario: Two players planned
- **WHEN** Ben built three houses in Sky and mortgaged LRT-2 Recto, and Carla sold a house
- **THEN** the sign has one line for Ben with both and one for Carla, and the houses and mortgage appear on the board

#### Scenario: Seven players planned
- **WHEN** seven players' plans happen at once
- **THEN** all seven lines fit on the board, also on a 960x540 TV, and the sign stays a little longer

#### Scenario: Trades too
- **WHEN** agreed trades and plans happen after the same turn
- **THEN** the trades show first, then the sign

#### Scenario: Nothing happened
- **WHEN** nobody planned, or every plan was skipped
- **THEN** no sign shows and the next turn starts at once

#### Scenario: Motion off
- **WHEN** motion is Off
- **THEN** the sign shows without movement for the same time


### Requirement: Trimmed extras on a slow screen
Before a slow board switches to Simple it SHALL first stay on Full with small extras reduced: fewer confetti and sparks, no exhaust puffs, no flag sway, a steady glow, a still turn ring and no idle shake. Main animations SHALL still play. Trimming SHALL start when frames typically take over 25 ms; Simple SHALL need over 40 ms.

#### Scenario: First sign of a slow screen
- **WHEN** the board's frames typically take 30 ms for three checks in a row on Full
- **THEN** the extras are trimmed, every main animation still plays, and Settings still says Full

#### Scenario: Very slow after trimming
- **WHEN** the trimmed board's frames typically take 45 ms for three checks in a row
- **THEN** it switches to Simple and says this screen was struggling, as before

#### Scenario: A fast screen
- **WHEN** frames typically take 17 ms
- **THEN** nothing is trimmed and every extra plays

#### Scenario: Celebration on a trimmed board
- **WHEN** the game ends while extras are trimmed
- **THEN** the sign, parade, confetti and podium all appear, with fewer confetti pieces and sparks

#### Scenario: One hiccup
- **WHEN** a single long pause interrupts otherwise smooth motion
- **THEN** nothing is trimmed and the motion does not change

#### Scenario: Screen asleep or just loaded
- **WHEN** frames are missed because the board was hidden, asleep, paused or still loading
- **THEN** they are not counted as slowness

#### Scenario: Full chosen by hand
- **WHEN** someone chose Full in Settings and the board is a little slow
- **THEN** nothing is trimmed until the board is reloaded

## ADDED Requirements

### Requirement: Light rent coins
The coins that fly when money moves between players SHALL look as approved, and SHALL NOT repaint the payer's or the owner's card on every frame while they fly.

#### Scenario: Paying rent
- **WHEN** Ana pays Ben rent at Full motion
- **THEN** the coins, Ben's glow and Ana's flash look as before, and the cards are not repainted during the flight

#### Scenario: Heavy effect added later
- **WHEN** someone changes the coins to animate a card's shadow or colour
- **THEN** an automatic check fails and names it
