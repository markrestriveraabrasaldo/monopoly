## ADDED Requirements

### Requirement: House cost by colour
The system SHALL charge the same amount for each house, and for the step from 4 houses to a tower, anywhere in a colour: ₱500 for Maroon and Leaf, ₱750 for Sky, and ₱1,000 for Rose, Mango, Chili, Gold and Navy. Selling a building SHALL give back half of that amount. The phone SHALL show the amount before the player confirms, and the game SHALL charge exactly the amount shown.

#### Scenario: Building on Sky
- **WHEN** a player who owns all of Sky builds a house on Quiapo
- **THEN** their phone shows ₱750 before they confirm and their cash drops by ₱750

#### Scenario: Building on Navy
- **WHEN** a player who owns all of Navy builds a house on Forbes Park
- **THEN** their cash drops by ₱1,000

#### Scenario: Selling a Sky house
- **WHEN** a player sells a house on Quiapo
- **THEN** they receive ₱375

#### Scenario: Just short of the cost
- **WHEN** a player with ₱749 tries to build on Sky
- **THEN** the build is refused, nothing changes, and their phone says they need more cash

#### Scenario: A phone sends its own amount
- **WHEN** a build action arrives with an amount added to it
- **THEN** the game ignores that amount and charges the colour's cost
