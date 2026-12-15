# board-presentation Delta

## MODIFIED Requirements

### Requirement: Ownership, buildings and mortgages on squares
A property's square SHALL show its owner's badge in the owner's token colour, the rent a player landing there now would pay, its houses or tower on the colour band, and a faded mortgaged look while it is mortgaged. The rent shown SHALL always equal the rent the game would charge.

#### Scenario: Owned district with houses
- **WHEN** a player owns Tondo with 2 houses
- **THEN** Tondo shows that player's badge, 2 houses and the rent for 2 houses, and no price

#### Scenario: Full colour set
- **WHEN** a player comes to own every property of a colour set with no buildings
- **THEN** each square in the set shows double its base rent

#### Scenario: Stations
- **WHEN** a player who owns one station buys a second
- **THEN** both stations show the rent for two stations

#### Scenario: Utility rent depends on the dice
- **WHEN** a player owns one utility
- **THEN** its square says the rent is the dice total times the multiplier, not a fixed amount

#### Scenario: Mortgaged property
- **WHEN** a property is mortgaged
- **THEN** its square shows the faded mortgaged look, its owner's badge and that it charges no rent

#### Scenario: Owner left the game
- **WHEN** a property's owner is no longer in the game and the property returned to the bank
- **THEN** the square shows no badge and no rent, and shows its price again

#### Scenario: Readable and contained
- **WHEN** the board is shown at 1920 by 1080 with the highest rent on the square with the longest name
- **THEN** the rent is readable at the size required for a television and stays inside its square
