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
Vehicles SHALL stand inside the place they are on, never on a neighbouring place or on the middle of the board. The place SHALL make room for them, so its name, its price and its owner badge with the rent can still be read.

#### Scenario: One vehicle
- **WHEN** Ben stands on Sampaloc
- **THEN** his whole vehicle is inside Sampaloc and the name Sampaloc can be read in full

#### Scenario: Start of the game
- **WHEN** every player stands on Kilometer Zero
- **THEN** all their vehicles are inside Kilometer Zero, side by side, and none is on Tondo or Forbes Park

#### Scenario: Full square
- **WHEN** 8 vehicles stand on one square
- **THEN** the name can still be read and each vehicle can be told apart

#### Scenario: Long name with a high rent
- **WHEN** a vehicle stands on Bonifacio Global City with a tower on it
- **THEN** the name, the owner badge and the five-figure rent are all inside the place

#### Scenario: Vehicle leaves
- **WHEN** the last vehicle moves away
- **THEN** the place shows its picture or colour band and its words as before
