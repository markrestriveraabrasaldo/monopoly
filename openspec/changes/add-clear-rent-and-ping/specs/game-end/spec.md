# game-end Delta

## MODIFIED Requirements

### Requirement: Debt settlement
The system SHALL put a player who owes more than their cash into debt settlement, in which they can sell buildings, mortgage properties, and trade as permitted, and cannot roll or end their turn. A debt for rent SHALL stay open after their cash covers it until that player chooses to pay it. Any other debt SHALL be paid automatically as soon as their cash covers it.

#### Scenario: Enough raised for the rent
- **WHEN** a player who owes rent mortgages a property and their cash now covers it
- **THEN** no money moves, the rent is still owed, and their phone offers Pay rent and shows what they will keep

#### Scenario: Player pays the rent
- **WHEN** that player presses Pay rent
- **THEN** the rent moves to the owner once, the board announces the payment, and the player continues their turn, rolling again if doubles gave them another roll

#### Scenario: Player raises the money
- **WHEN** a player in debt settlement for a tax, card payment or fee (not rent) raises enough cash
- **THEN** the debt is paid at once and the player continues their turn

#### Scenario: Rent the player can afford
- **WHEN** the current player lands on rent that their cash covers
- **THEN** it is paid automatically and no Pay rent step appears

#### Scenario: Paying without enough
- **WHEN** a player who owes rent sends Pay rent while their cash is below it
- **THEN** the action is refused, nothing changes, and their phone says how much is still needed

#### Scenario: Someone else tries to pay
- **WHEN** a player who owes nothing, or the board, sends Pay rent
- **THEN** the action is refused and the game is unchanged

#### Scenario: Ending the turn while in debt
- **WHEN** a player in debt settlement tries to roll or end their turn
- **THEN** the action is refused

#### Scenario: Bankruptcy while holding enough
- **WHEN** a player who owes rent and holds enough to pay it declares bankruptcy
- **THEN** the action is refused and their phone says they have enough to pay

#### Scenario: Timer expires during debt settlement
- **WHEN** the turn timer reaches zero while a player is in debt settlement
- **THEN** the system sells their buildings and mortgages their properties in a fixed order until the debt is covered, pays it, and declares them bankrupt if it still is not covered

#### Scenario: Timer expires with enough raised
- **WHEN** the turn timer reaches zero while a player holds enough for the rent they owe
- **THEN** the rent is paid and nothing more of theirs is sold or mortgaged
