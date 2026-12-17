## ADDED Requirements

### Requirement: Plans are private
The system SHALL send a player's plans, and which of them were skipped and why, only to that player's own phone. The board and other phones SHALL learn of a plan only when it has happened.

#### Scenario: Someone else looks
- **WHEN** Ben has planned two houses and Carla's phone or the board receives the game
- **THEN** it has nothing about Ben's plans

#### Scenario: Skipped plan
- **WHEN** Ben's plan is skipped because Ben is short of cash
- **THEN** no other device learns that there was a plan or that Ben was short
