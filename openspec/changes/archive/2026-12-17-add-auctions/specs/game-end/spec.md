# game-end Specification Delta

## MODIFIED Requirements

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
