# state-visibility Specification Delta

## MODIFIED Requirements

### Requirement: Public event history
The system SHALL keep a running history of public events (rolls, moves, purchases, rent and tax payments with their amounts, cards drawn, buildings, mortgages, completed trades without cash amounts, detentions, pauses, removals, bankruptcies) and show it on the board, newest first. Every player an entry is about SHALL start a line of their own, with a thin line between entries.

#### Scenario: Rent appears in the history
- **WHEN** a player pays rent
- **THEN** the history shows who paid and how much on one line, and who got it and for which property on the next

#### Scenario: Who goes first
- **WHEN** the game starts
- **THEN** the history lists the players in turn order, one line each, with what they rolled

#### Scenario: History holds no secrets
- **WHEN** any event is added to the history
- **THEN** it contains no cash balance, no trade cash amount, no seat secret and no join or transfer code
