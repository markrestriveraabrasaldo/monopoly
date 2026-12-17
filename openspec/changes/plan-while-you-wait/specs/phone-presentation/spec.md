## ADDED Requirements

### Requirement: The phone shows the player's plans
While a player waits, Properties SHALL list their plans with the place, the amount and a button to take each back, and SHALL say when they happen, how much cash the player will have and that only they can see it. Hand SHALL say how many things are planned. Before a house or a mortgage is planned the phone SHALL ask and say that it can be taken back.

#### Scenario: Planning
- **WHEN** Ben plans a house on Quiapo during Ana's turn
- **THEN** Ben's phone asks "Plan a house on Quiapo for ₱750?", then lists it under "When Ana's turn ends" with ₱750 less cash

#### Scenario: A plan that can't happen any more
- **WHEN** Ben's cash drops below what the plans need while Ana plays
- **THEN** the list says which plan can't happen now and why

#### Scenario: It happened
- **WHEN** the turn ends and the plans happened
- **THEN** Ben's phone says what was done and how much cash it cost or brought

#### Scenario: It was skipped
- **WHEN** a plan was skipped
- **THEN** Ben's phone says what was not done, why, and that nothing was paid, and Properties keeps saying it until the next turn ends

#### Scenario: Small phone
- **WHEN** the list is shown on a screen 320 pixels wide
- **THEN** no text is cut off and every button is at least 44 pixels high

## MODIFIED Requirements

### Requirement: Buttons say why they can't be used
On Properties and Trade, an action that can't be used now SHALL be greyed with a short reason beside it. The reason SHALL match what the server would refuse.

#### Scenario: Houses in the colour
- **WHEN** Ben looks at Quiapo while Sampaloc has a house
- **THEN** Mortgage is greyed and says to sell the houses in this colour first

#### Scenario: Not your turn
- **WHEN** Ben opens a card during Ana's turn
- **THEN** Build, Sell and Mortgage can be used to plan, and the card says it happens when Ana's turn ends

#### Scenario: Already planned
- **WHEN** Ben planned to mortgage a place and opens its card
- **THEN** Mortgage is greyed and says it is already planned

#### Scenario: Raising money outside the turn
- **WHEN** a player owes the bank a fee during another player's turn
- **THEN** Sell and Mortgage can be used and Build says to pay first

#### Scenario: Tapping it anyway
- **WHEN** a player taps a greyed button
- **THEN** it wiggles, or changes colour on reduce motion, and nothing is sent
