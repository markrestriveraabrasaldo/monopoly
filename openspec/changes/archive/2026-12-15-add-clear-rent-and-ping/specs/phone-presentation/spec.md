# phone-presentation Delta

## ADDED Requirements

### Requirement: Rent to pay panel
While a player owes rent they could not afford, their phone SHALL show the rent, who it goes to, their own cash, and either how much is still needed or what they will keep after paying, updated after every change. Only that player's phone SHALL show their cash or how close they are.

#### Scenario: Still short
- **WHEN** a player with 500 owes 1,200 rent to Mark
- **THEN** their phone says they owe Mark ₱1,200, have ₱500 and still need ₱700, and that they can sell buildings, mortgage or trade

#### Scenario: What each sale brings
- **WHEN** a player looks at their properties to raise money
- **THEN** each available sell or mortgage button says how much cash it brings in

#### Scenario: Enough raised
- **WHEN** their cash reaches 1,350
- **THEN** the phone says they have enough and will keep ₱150 after paying, and shows Pay rent

#### Scenario: Cannot raise enough
- **WHEN** nothing is left to sell or mortgage and they are still short
- **THEN** the phone says so and that they can trade or declare bankruptcy

#### Scenario: Other screens
- **WHEN** a player raising rent reaches the amount they need
- **THEN** the board and other phones still say only who owes what to whom, and receive nothing that says the player now has enough

#### Scenario: Phone reconnects
- **WHEN** the player's phone reconnects while the rent is owed
- **THEN** the panel shows the current amounts again

### Requirement: Property cards
Every player's phone SHALL let them open a full card for each property they own, from Hand and from Properties, which list only their own properties. The card shows: name, colour, picture, price, owner, every rent step with the current one marked, building cost and what selling a building returns where it applies, mortgage value, and the cost to lift a mortgage. Opening a card SHALL NOT tell anyone else.

#### Scenario: Own district
- **WHEN** a player taps one of their districts that has 2 houses
- **THEN** the card lists the rent for the land, the full set, 1 to 4 houses and the tower, with 2 houses marked as today's rent

#### Scenario: Station and utility
- **WHEN** a player opens a station or a utility they own
- **THEN** the card shows rent by the number owned, or the dice multiplier with a worked example, and says it cannot be built on

#### Scenario: Only their own
- **WHEN** a player opens Properties
- **THEN** it lists only the properties they own, and nothing about the others

#### Scenario: Mortgaged property
- **WHEN** a player opens one of their mortgaged properties
- **THEN** the card says it charges no rent until the mortgage is lifted, and what lifting costs

#### Scenario: Small phone
- **WHEN** a card is opened on a screen 320 pixels wide
- **THEN** every line can be read by scrolling and the close button stays reachable
