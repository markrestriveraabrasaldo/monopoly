## ADDED Requirements

### Requirement: Plans between turns
When plans happen as a turn ends, the board SHALL show one sign with the words "Between turns" and "MAY GALAW!" and one line for each player saying what they built, sold, mortgaged or lifted, after any trades between turns and before the next turn's sign. The sign SHALL NOT show cash. The next player SHALL NOT be able to roll before it is over, and their turn clock SHALL start after it. Phones SHALL say that players built, sold or mortgaged while they waited.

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
