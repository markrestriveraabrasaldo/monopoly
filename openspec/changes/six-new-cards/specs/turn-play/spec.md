## ADDED Requirements

### Requirement: Cards that move money between players
A card MAY make every other player in the game pay the player who drew it, or make that player pay every other player in the game. The amount SHALL be the same for each. Players who are out SHALL neither pay nor get anything. The board and the phones SHALL say who paid and how much each.

#### Scenario: Birthday
- **WHEN** Ana draws the birthday card with Ben, Carla and Dodong in the game
- **THEN** each of them pays Ana ₱500, the board says that Ana gets ₱500 from each player, Ana's phone says she got ₱1,500 in all, and Ben's phone says it is Ana's birthday and shows ₱500 leaving

#### Scenario: Karaoke bet
- **WHEN** Ana draws the bet card with three other players in the game
- **THEN** Ana pays each of them ₱500, the board says that Ana pays ₱500 to each player, and Ben's phone shows ₱500 arriving and why

#### Scenario: A player who is out
- **WHEN** Dodong is out of the game and Ana draws the birthday card
- **THEN** only Ben and Carla pay

#### Scenario: Someone cannot pay for the birthday
- **WHEN** Ben has ₱200 when Ana draws the birthday card
- **THEN** the others pay, Ben keeps his ₱200 and owes Ana ₱500, his phone says so and what he can do, Ana's phone says that Ben still owes her, and Ana can go on with her turn

#### Scenario: The bet is more than the player has
- **WHEN** Ana has ₱1,000 when she must pay three players ₱500 each
- **THEN** nobody is paid yet, Ana owes the other players ₱1,500 and cannot end her turn, and when she has raised it each of them gets ₱500 at once

#### Scenario: A client asks for money
- **WHEN** a client's request names a card, an amount or the players who should pay
- **THEN** the names are ignored or the request is refused, and no money moves

### Requirement: Cards that charge more than normal rent
A card MAY send a player to the nearest station for double rent, or to the nearest utility for 100 times the dice they just rolled. Nothing more SHALL be charged when the place is unowned, mortgaged or their own. The board SHALL say that it is double rent or 100 times the dice.

#### Scenario: Crowded train
- **WHEN** Ana draws the crowded-train card and Ben owns the nearest station and one other
- **THEN** Ana moves there and pays Ben ₱1,000, and the board labels it Double rent

#### Scenario: Brownout
- **WHEN** Ana rolled 7 in all, draws the brownout card, and Ben owns the nearest utility
- **THEN** Ana moves there and pays Ben ₱700, and the board labels it 100 × dice

#### Scenario: Nobody owns it
- **WHEN** the nearest station or utility has no owner
- **THEN** Ana pays no rent and may buy it at its normal price

#### Scenario: Mortgaged or her own
- **WHEN** the place is mortgaged or Ana owns it
- **THEN** no rent is charged

#### Scenario: Not enough for the double rent
- **WHEN** the double rent is more than Ana's cash
- **THEN** she owes Ben the double rent and settles it like any rent
