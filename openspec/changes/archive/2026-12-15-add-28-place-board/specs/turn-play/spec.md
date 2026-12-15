# Spec Delta

## MODIFIED Requirements

### Requirement: Paying rent
The system SHALL charge rent automatically when the current player lands on a property owned by another player that is not mortgaged, and SHALL pay it to the owner. Rent SHALL follow the property's rent table: base rent, doubled for a complete unbuilt colour set, the listed amount per building level, the number of transit stations the owner holds (₱250 for one, ₱500 for two, ₱1,000 for three and ₱2,000 for all four), and the dice roll multiplier for utilities.

#### Scenario: Rent is paid
- **WHEN** the current player lands on another player's unmortgaged property
- **THEN** the rent is moved from the current player to the owner and the board announces the payment

#### Scenario: Mortgaged property
- **WHEN** the current player lands on another player's mortgaged property
- **THEN** no rent is charged

#### Scenario: Own property
- **WHEN** the current player lands on a property they own
- **THEN** no rent is charged

#### Scenario: Rent larger than cash
- **WHEN** the rent is more than the current player's cash
- **THEN** the player enters debt settlement for the amount owed to the owner and cannot end their turn until it is settled

#### Scenario: All four stations
- **WHEN** the current player lands on an unmortgaged station whose owner holds all four stations
- **THEN** the rent is ₱2,000, and the board says who was paid and for which station

#### Scenario: Complete colour of two
- **WHEN** the current player lands on Pandacan with no buildings and its owner also owns Baclaran
- **THEN** the base rent is doubled

#### Scenario: Only one of a pair
- **WHEN** the current player lands on Pandacan and its owner does not own Baclaran
- **THEN** the base rent is charged and not doubled
