# game-tutorial Specification Delta

## ADDED Requirements

### Requirement: The trade offer tip ends with the offer
The trade offer tip SHALL leave the board within one second once no trade offer is open.

#### Scenario: Trade done while the tip plays
- **WHEN** the only open offer is accepted while the tip is showing
- **THEN** its caption and voice stop before the trade animation is over

#### Scenario: Another offer is still open
- **WHEN** one of two offers is declined while the tip is showing
- **THEN** the tip carries on
