# Spec Delta

## ADDED Requirements

### Requirement: Games saved on the 36-square board
The system SHALL move a game saved on the 36-square board to the 40-square board the first time its room is loaded, matching squares by place. Tokens, owners, buildings, mortgages, debts, a purchase waiting for an answer and an open trade SHALL stay with the same named places, and cash, cards and the turn SHALL be unchanged. New places SHALL start unowned.

#### Scenario: A game carries on
- **WHEN** a room saved with a token on Quiapo and houses on Forbes Park is loaded after the update
- **THEN** the board shows the token on Quiapo and the houses on Forbes Park, and the same player has the turn

#### Scenario: Loaded again
- **WHEN** a game that was already moved is loaded again
- **THEN** nothing moves a second time

#### Scenario: Old page still open
- **WHEN** a phone or board still running the old version connects
- **THEN** it is asked to refresh and cannot act until it does
