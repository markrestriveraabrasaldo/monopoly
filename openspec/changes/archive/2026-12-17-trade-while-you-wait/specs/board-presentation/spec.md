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

### Requirement: Vehicles beside the name
Vehicles SHALL stand on top of the place they are on, centred in it and fully inside it, even when they cover its name while they are there.

#### Scenario: One vehicle
- **WHEN** Ben stands on Sampaloc
- **THEN** his vehicle is in the middle of Sampaloc, on top of its sign

#### Scenario: Start of the game
- **WHEN** every player stands on Kilometer Zero
- **THEN** all their vehicles are inside Kilometer Zero, and none is on Tondo or Forbes Park

#### Scenario: Full square
- **WHEN** 8 vehicles stand on one square
- **THEN** each vehicle can be told apart and all are inside that square
