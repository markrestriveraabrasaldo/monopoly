# game-end Specification

## Purpose

Defines how players go out of the game and how a game finishes: settling debts, bankruptcy, the optional game time limit, net worth, and declaring the winner.

## Requirements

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

### Requirement: Bankruptcy
The system SHALL declare a player bankrupt when they cannot cover a debt after selling all buildings and mortgaging all properties, or when they choose to declare bankruptcy while in debt settlement and confirm. A bankrupt player SHALL be out of the game permanently. A creditor who is a player SHALL receive the bankrupt player's cash first, then pay the bank 10 percent of the mortgage value, rounded up, for each mortgaged property received, or enter debt settlement owing the bank.

#### Scenario: Bankrupt to another player
- **WHEN** a player goes bankrupt owing another player
- **THEN** their buildings are sold to the bank, and their remaining cash, properties and release cards pass to that creditor, with mortgaged properties staying mortgaged

#### Scenario: Creditor pays the fee on inherited mortgages
- **WHEN** Ben goes bankrupt to Mark and Mark receives Ermita, mortgaged for 800, and Malate, not mortgaged
- **THEN** Mark pays the bank 80 for Ermita, owns both, and Ermita stays mortgaged

#### Scenario: Creditor cannot pay the fee
- **WHEN** the fees on the inherited mortgages are more than the creditor's cash after receiving the bankrupt player's cash
- **THEN** the creditor enters debt settlement owing the bank the unpaid fees, can sell buildings or mortgage properties to cover it, and cannot roll or end a turn until it is paid

#### Scenario: Creditor's fee debt and the turn timer
- **WHEN** the creditor is still in debt settlement for the fee when their turn timer runs out
- **THEN** the system sells and mortgages in the fixed order as for any debt, and declares them bankrupt to the bank if it still cannot be covered

#### Scenario: Going out explained
- **WHEN** Ben goes bankrupt owing Mark 1,200 in rent
- **THEN** the board says that Ben is out, that he could not pay 1,200 rent to Mark, and that his properties go to Mark; Ben's phone says he is out of the game, why, where his properties and cash went, and that he can keep watching; Mark's phone lists what he received and any fee he paid and why

#### Scenario: Bankrupt to the bank
- **WHEN** a player goes bankrupt owing the bank
- **THEN** their buildings are removed, their properties become unowned and unmortgaged, no fee is charged to anyone, and the board says the properties go back to the bank, and that they are auctioned next when auctions are on and the game goes on

#### Scenario: Declaring bankruptcy when not in debt
- **WHEN** a player who is not in debt settlement sends a declare-bankruptcy action
- **THEN** the action is refused

#### Scenario: Declaring bankruptcy for someone else
- **WHEN** a device sends a declare-bankruptcy action naming another player's seat
- **THEN** the action is refused and that player's state is unchanged

#### Scenario: Another player cannot pay or skip the creditor's fee
- **WHEN** a device other than the creditor's sends an action to pay, settle or cancel the creditor's fee
- **THEN** the action is refused and the creditor's debt is unchanged

### Requirement: Last player standing
The system SHALL end the game and declare the winner as soon as only one player remains in the game, whether the others went bankrupt, left or were removed.

#### Scenario: One player remains
- **WHEN** a bankruptcy leaves exactly one player in the game
- **THEN** the game ends and that player is shown as the winner on the board and on every phone

#### Scenario: Action after the game has ended
- **WHEN** any player sends a game action after the game has ended
- **THEN** the action is refused

### Requirement: Game time limit
The system SHALL count play time from the start of the game when a time limit was set, excluding time while the game is paused or the server is unavailable. When the limit is reached the game SHALL end as soon as the current turn finishes.

#### Scenario: Time runs out
- **WHEN** the game clock reaches zero during a player's turn
- **THEN** the board shows that this is the final turn, and the game ends when that turn finishes

#### Scenario: No time limit
- **WHEN** the host chose no time limit
- **THEN** no game clock is shown and the game ends only by last player standing

#### Scenario: A client cannot change the clock
- **WHEN** a client sends a request to add time to or end the game clock
- **THEN** the request is refused

### Requirement: Net worth and winner at the time limit
The system SHALL compute each remaining player's net worth as cash, plus the listed price of each unmortgaged property, plus half the listed price of each mortgaged property, plus the purchase cost of every building. At the time limit the player with the highest net worth SHALL win; players with equal highest net worth SHALL share the win.

#### Scenario: Richest player wins
- **WHEN** the game ends at the time limit and one player has the highest net worth
- **THEN** that player is declared the winner and the board shows every remaining player's net worth

#### Scenario: Tie
- **WHEN** two players have exactly the same highest net worth at the time limit
- **THEN** both are declared joint winners

#### Scenario: Net worth is not revealed during play
- **WHEN** the game is still in progress
- **THEN** no phone and not the board can obtain another player's net worth or cash

### Requirement: True reason for going out
When a player goes bankrupt, the board and that player's phone SHALL say they could not pay even after selling everything only if nothing was left to sell or mortgage. Otherwise they SHALL say the player chose to go bankrupt.

#### Scenario: Nothing left
- **WHEN** Carla owes Ben ₱350 and goes bankrupt with no building and every place mortgaged
- **THEN** the board and Carla's phone say Carla couldn't pay ₱350 rent to Ben, even after selling everything

#### Scenario: Chose to stop early
- **WHEN** Carla owes Ben ₱350, still has 3 places to mortgage and declares bankruptcy
- **THEN** the board says Carla couldn't pay ₱350 rent to Ben and chose to go bankrupt, and nothing says Carla sold everything

#### Scenario: Game saved before this change
- **WHEN** a player went out before the update
- **THEN** the screens say the player couldn't pay, without saying what was sold

#### Scenario: No cash revealed
- **WHEN** any reason is shown
- **THEN** it contains no player's cash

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
