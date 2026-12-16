# phone-presentation Specification Delta

## ADDED Requirements

### Requirement: Properties grouped by colour
The Properties page SHALL show the player's own places as drawn cards grouped by colour, stations and utilities, and SHALL say how many places of each colour the player has and how many it takes. It SHALL say houses and tower, never a level.

#### Scenario: Part of a colour
- **WHEN** Ana owns Malate and Cubao
- **THEN** the Mango group shows both cards and says Ana has 2 of 3 and needs Pasay for double rent and houses

#### Scenario: Whole colour
- **WHEN** Ben owns all of Sky
- **THEN** the group says the colour is complete, rent is doubled on places without houses, and Ben can build

#### Scenario: Nothing owned
- **WHEN** a player owns nothing
- **THEN** one line says places they buy will show here, with no empty groups

#### Scenario: Small phone
- **WHEN** the page is opened on a screen 320 pixels wide
- **THEN** no text is cut off and every button is at least 44 pixels high

### Requirement: Buttons say why they can't be used
On Properties and Trade, an action that can't be used now SHALL be greyed with a short reason beside it. The reason SHALL match what the server would refuse.

#### Scenario: Houses in the colour
- **WHEN** Ben looks at Quiapo while Sampaloc has a house
- **THEN** Mortgage is greyed and says to sell the houses in this colour first

#### Scenario: Not your turn
- **WHEN** Ben opens a card during Ana's turn
- **THEN** Build and Mortgage are greyed and say they can be used on Ben's turn

#### Scenario: Raising money outside the turn
- **WHEN** a player owes the bank a fee during another player's turn
- **THEN** Sell and Mortgage can be used and Build says to pay first

#### Scenario: Tapping it anyway
- **WHEN** a player taps a greyed button
- **THEN** it wiggles, or changes colour on reduce motion, and nothing is sent

### Requirement: Small moments for property actions
The phone SHALL show a short moment of at most one second when the player builds, sells a house, mortgages, lifts a mortgage or sends an offer. It SHALL NOT block taps.

#### Scenario: Building
- **WHEN** Ben builds on Santa Mesa
- **THEN** a house drops onto the Santa Mesa card and Ben's cash counts down

#### Scenario: Refused
- **WHEN** the server refuses the action
- **THEN** no moment plays and the phone says why

#### Scenario: Reduce motion
- **WHEN** the phone is set to reduce motion
- **THEN** the card changes at once without moving
