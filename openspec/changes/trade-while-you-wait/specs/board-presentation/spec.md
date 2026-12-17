# board-presentation Specification Delta

## MODIFIED Requirements

### Requirement: Between turns
While nobody has rolled in a turn, the centre SHALL show up to two players who are one place away from a full colour and which place they need, under the turn banner. It SHALL name only places nobody owns, so that the board never hints at a trade.

#### Scenario: One away
- **WHEN** Ana owns Malate and Pasay and nobody owns Cubao
- **THEN** the centre says Ana needs Cubao to complete Mango

#### Scenario: Another player owns the place
- **WHEN** Ana owns Malate and Pasay and Ben owns Cubao
- **THEN** the centre does not say that Ana needs Cubao

#### Scenario: Nobody is close
- **WHEN** no player is one unowned place away
- **THEN** the centre shows the title and turn banner as today

#### Scenario: Dice roll
- **WHEN** the player rolls
- **THEN** the line gives way to the dice

#### Scenario: No cash
- **WHEN** the line is shown
- **THEN** it says nothing about who can afford the place
