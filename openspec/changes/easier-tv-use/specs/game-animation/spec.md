# game-animation Specification Delta

## MODIFIED Requirements

### Requirement: Time budget
The animation for one ordinary turn (roll, move, land, and one payment or purchase) SHALL finish within 4 seconds of the board receiving it. The server SHALL NOT wait for any animation: it accepts an action as soon as the rules allow. The board's history and notices SHALL wait until the motion has finished, so they do not say the result first.

#### Scenario: Ordinary turn
- **WHEN** a player rolls, lands on an owned district and pays rent
- **THEN** all animation for it has finished within 4 seconds

#### Scenario: Acting during an animation
- **WHEN** the next player rolls while the previous turn's animation is still playing
- **THEN** the roll is accepted at once and the board plays the new animation after the current one

#### Scenario: The history during a move
- **WHEN** a token is still moving
- **THEN** the history does not yet say where it lands or what happens there
