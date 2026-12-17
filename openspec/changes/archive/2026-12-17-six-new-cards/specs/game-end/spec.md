## ADDED Requirements

### Requirement: More than one debt
A player SHALL settle one debt at a time, in the order they came. A new debt SHALL wait behind the one they have, and SHALL NOT be lost, merged with a debt to someone else, or taken from the cash they are raising for the first one.

#### Scenario: A second debt
- **WHEN** Ben owes Ana ₱500 and then must pay Carla ₱500 for her birthday
- **THEN** Ben pays Ana first, and then owes Carla, or pays her at once if he has enough left

#### Scenario: Another player tries to settle it
- **WHEN** Carla's device sends an action to pay or cancel Ben's debt
- **THEN** it is refused and Ben's debts are unchanged

#### Scenario: Bankrupt with two debts
- **WHEN** Ben goes bankrupt while two debts are open
- **THEN** the player he owed first gets his things, the other debt ends, and the board says who he owed

### Requirement: Debts to a player who goes out
When a player who is owed money goes out, the debt SHALL be owed to the player who received their things, or be called off when the bank did. A debt shared by several players SHALL get smaller by the share of one who goes out.

#### Scenario: The birthday player leaves
- **WHEN** Ben owes Ana ₱500 and Ana leaves the game
- **THEN** Ben owes nothing and can go on

#### Scenario: The birthday player goes bankrupt to someone
- **WHEN** Ben owes Ana ₱500 and Ana goes bankrupt owing Carla
- **THEN** Ben owes Carla ₱500

#### Scenario: Bankrupt to the one who owes
- **WHEN** Ben owes Ana ₱500 and Ana goes bankrupt owing Ben
- **THEN** Ben owes nothing

#### Scenario: A player leaves before the bet is paid
- **WHEN** Ana owes three players ₱500 each and one of them leaves
- **THEN** Ana owes ₱1,000 to the other two
