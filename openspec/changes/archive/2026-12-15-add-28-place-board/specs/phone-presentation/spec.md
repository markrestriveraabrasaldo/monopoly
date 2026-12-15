# Spec Delta

## ADDED Requirements

### Requirement: Property cards match the size of the group
A property card SHALL list the rent for every number of stations a player can own, one to four, and SHALL say how many places its colour has, so a player knows what they still need for double rent and houses.

#### Scenario: Station card
- **WHEN** a player opens the card of PNR Tutuban
- **THEN** it lists the rent for 1, 2, 3 and 4 stations owned

#### Scenario: Colour of two
- **WHEN** a player opens the card of Baclaran
- **THEN** it says the rent doubles with all 2 places of the Leaf colour

#### Scenario: Building without the whole colour
- **WHEN** a player who owns Baclaran but not Pandacan looks for a way to build on it
- **THEN** the phone does not offer to build, and the server refuses the action if it is sent anyway
