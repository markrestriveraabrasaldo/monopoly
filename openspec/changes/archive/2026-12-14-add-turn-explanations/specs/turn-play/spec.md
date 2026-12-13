## ADDED Requirements

### Requirement: Telling players what is happening
The system SHALL show, on the current player's phone, one plain line saying what they can do right now, and on every other phone what they may do while waiting. After doubles the phone and board SHALL say the player rolls again; in detention they SHALL list the ways out and number each try for doubles out of the maximum. History lines SHALL say why a player rolls again, went to detention, stayed there or got out.

#### Scenario: Doubles explained
- **WHEN** the current player rolls doubles and still owes a roll
- **THEN** their phone says "Doubles! Roll again" and warns when one more double sends them to detention, and the board shows the same under the turn banner

#### Scenario: Detention choices explained
- **WHEN** a detained player's turn starts and they have not rolled
- **THEN** their phone lists paying the release fee, using a release card if they hold one, and rolling for doubles, and the roll button shows the try number such as "try 2 of 3"

#### Scenario: Waiting player told what they may do
- **WHEN** it is another player's turn
- **THEN** the phone says whose turn it is and that the player may manage properties or offer the current player a trade

#### Scenario: Why history lines
- **WHEN** a player rolls doubles three times, misses a try in detention, or gets out of detention
- **THEN** the history says so in words, with the try number or how they got out

#### Scenario: No hint that contradicts the server
- **WHEN** a player cannot act (game paused, not in the game, or another trade is waiting on them)
- **THEN** the phone shows that state instead of an action hint, and no hint ever names an action the server would refuse at that moment
