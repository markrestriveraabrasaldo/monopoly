# trading Delta

## ADDED Requirements

### Requirement: Rent money cannot be traded away
A trade SHALL NOT complete if a player who owes rent holds enough to pay it before the trade and would not after it, counting any mortgage fee they would pay.

#### Scenario: Trade that keeps the rent covered
- **WHEN** a player who owes 1,200 rent and holds 1,500 completes a trade that leaves them with 1,300
- **THEN** the trade completes and the rent is still theirs to pay

#### Scenario: Trade that would leave them short
- **WHEN** a trade would leave that player with less than the rent they owe
- **THEN** nothing changes hands, the offer is closed, and the other player is told only that the trade could not go through

#### Scenario: Player who is still short
- **WHEN** a player who owes rent and does not yet hold enough trades to raise money
- **THEN** the trade follows the normal trading rules
