## ADDED Requirements

### Requirement: Rent for Tondo and Paco
The system SHALL charge these rents for Tondo and for Paco: ₱60 for the land only, ₱300 with 1 house, ₱840 with 2, ₱2,280 with 3, ₱3,000 with 4 and ₱3,720 with a tower. The land rent SHALL double when one player owns both and neither has a building. The phone's property card SHALL show these same amounts.

#### Scenario: One of the pair
- **WHEN** a player lands on Tondo and its owner does not own Paco
- **THEN** they pay ₱60

#### Scenario: Both places, no houses
- **WHEN** a player lands on Paco with no buildings and its owner also owns Tondo
- **THEN** they pay ₱120

#### Scenario: With houses
- **WHEN** a player lands on Tondo with 3 houses
- **THEN** they pay ₱2,280

#### Scenario: Mortgaged
- **WHEN** a player lands on Tondo while it is mortgaged
- **THEN** they pay nothing

#### Scenario: The card and the charge agree
- **WHEN** a player opens Tondo's property card
- **THEN** every rent on it is the amount the game charges
