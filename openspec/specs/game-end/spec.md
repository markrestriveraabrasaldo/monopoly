# game-end Specification

## Purpose

Defines how players go out of the game and how a game finishes: settling debts, bankruptcy, the optional game time limit, net worth, and declaring the winner.

## Requirements

### Requirement: Debt settlement
The system SHALL put a player who owes more than their cash into debt settlement, in which they can sell buildings, mortgage properties, and trade as permitted, and cannot roll or end their turn. The debt SHALL be paid automatically as soon as their cash covers it.

#### Scenario: Player raises the money
- **WHEN** a player in debt settlement mortgages a property and their cash now covers the debt
- **THEN** the debt is paid to the creditor and the player continues their turn

#### Scenario: Ending the turn while in debt
- **WHEN** a player in debt settlement tries to roll or end their turn
- **THEN** the action is refused

#### Scenario: Timer expires during debt settlement
- **WHEN** the turn timer reaches zero while a player is in debt settlement
- **THEN** the system sells their buildings and mortgages their properties in a fixed order until the debt is covered, and declares them bankrupt if it still is not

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
- **THEN** their buildings are removed, their properties become unowned and unmortgaged, no fee is charged to anyone, and the board says the properties go back to the bank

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
