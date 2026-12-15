# property-management Specification

## Purpose

Covers what an owner can do with their properties outside of landing on squares: building and selling buildings on complete colour sets, and mortgaging properties to raise cash.

## Requirements

### Requirement: Building on a complete colour set
The system SHALL let a player, on their own turn, buy a building for a district property only if they own every property in its colour set, none of the set is mortgaged, and they have the cash, after a confirmation step. Buildings SHALL be added evenly: a property cannot be more than one level above any other property in its set. Each property SHALL hold at most four houses and then one top-tier building.

#### Scenario: Player builds a house
- **WHEN** a player who owns a complete unmortgaged colour set buys a house on one of its properties on their turn and confirms
- **THEN** the house cost is deducted from their cash and the board shows the house on that property

#### Scenario: Incomplete set
- **WHEN** a player tries to build on a property whose colour set they do not fully own
- **THEN** the build is refused

#### Scenario: Uneven building
- **WHEN** a player tries to add a second house to a property while another property in the set has none
- **THEN** the build is refused

#### Scenario: Building on someone else's property
- **WHEN** a player sends a build action for a property owned by another player
- **THEN** the build is refused and the owner's property and cash are unchanged

#### Scenario: Not enough cash to build
- **WHEN** a player tries to build with less cash than the building cost
- **THEN** the build is refused

#### Scenario: Above the top tier
- **WHEN** a player tries to build on a property that already has the top-tier building
- **THEN** the build is refused

### Requirement: Selling buildings
The system SHALL let an owner sell a building back to the bank for half its cost, on their own turn or while settling a debt, keeping the set even: a property cannot be more than one level below any other property in its set.

#### Scenario: Owner sells a house
- **WHEN** an owner sells a house from the most-built property in a set
- **THEN** half the house cost is added to their cash and the board shows one fewer house

#### Scenario: Uneven selling
- **WHEN** an owner tries to sell a house from a property that has fewer houses than another property in the set
- **THEN** the sale is refused

#### Scenario: Selling another player's building
- **WHEN** a player sends a sell-building action for a property they do not own
- **THEN** the sale is refused and nothing changes

### Requirement: Mortgaging
The system SHALL let an owner mortgage a property with no buildings anywhere in its colour set, on their own turn or while settling a debt, after a confirmation step. The owner SHALL receive the property's mortgage value, and the property SHALL charge no rent while mortgaged.

#### Scenario: Owner mortgages
- **WHEN** an owner mortgages an unbuilt property and confirms
- **THEN** the mortgage value is added to their cash and the board marks the property as mortgaged

#### Scenario: Buildings in the set
- **WHEN** an owner tries to mortgage a property while any property in its colour set has a building
- **THEN** the mortgage is refused

#### Scenario: Already mortgaged
- **WHEN** an owner tries to mortgage a property that is already mortgaged
- **THEN** the mortgage is refused and no cash is paid

#### Scenario: Mortgaging another player's property
- **WHEN** a player sends a mortgage action for a property they do not own
- **THEN** the mortgage is refused and the owner's property is unchanged

### Requirement: Lifting a mortgage
The system SHALL let an owner, on their own turn, lift a mortgage by paying the mortgage value plus 10 percent, rounded up to a whole unit of play money.

#### Scenario: Owner lifts a mortgage
- **WHEN** an owner with enough cash lifts the mortgage on their property
- **THEN** the mortgage value plus 10 percent is deducted from their cash and the property charges rent again

#### Scenario: Not enough cash to lift
- **WHEN** an owner tries to lift a mortgage with less cash than the amount due
- **THEN** the request is refused and the property stays mortgaged

#### Scenario: Lifting a mortgage on another player's property
- **WHEN** a player sends a lift-mortgage action for a property they do not own
- **THEN** the request is refused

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
