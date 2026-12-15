# Spec Delta

## MODIFIED Requirements

### Requirement: Sign-style squares
The board SHALL draw each of the 40 squares as a painted route sign showing its name in upright lettering. A district SHALL show its colour band, and an unowned property SHALL show its price. Text on a square SHALL NOT be rotated to follow the board's edge.

#### Scenario: District square
- **WHEN** the board shows an unowned district
- **THEN** the square shows the district's name, its set colour band and its price, all upright

#### Scenario: Longest names fit
- **WHEN** the board shows "Bonifacio Global City" and "Barangay Clearance Fee"
- **THEN** each name is fully visible inside its own square and does not overlap its neighbours

#### Scenario: Unknown square kind
- **WHEN** the board is given a square whose kind it has no drawing for
- **THEN** it still shows the square's name on a plain sign and the rest of the board is unaffected

## ADDED Requirements

### Requirement: Board layout
The board SHALL be a loop of 40 squares with Kilometer Zero, Presinto, Luneta Rest Stop and Huli Ka! on its corners. It SHALL have 28 places to buy: 22 districts in 8 colours, 4 train stations and 2 utilities. All places of one colour SHALL be on the same side of the board, and each side SHALL have one train station. Maroon and Leaf SHALL have 2 places each and every other colour 3.

#### Scenario: A colour stays on one side
- **WHEN** the board is shown
- **THEN** no colour has places on two sides of the board

#### Scenario: New places are explained like the others
- **WHEN** a token stops on Baclaran or PNR Tutuban while it is unowned
- **THEN** the board shows its name, picture and price and says the player can buy it, and that player's phone offers to buy it or not

#### Scenario: A layout that breaks the rules
- **WHEN** the board content has a colour on two sides, a missing square or a colour with the wrong number of places
- **THEN** the content check fails and names the problem, so the board cannot be released
