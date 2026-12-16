# game-room Specification Delta

## ADDED Requirements

### Requirement: Settings explain themselves
Beside the turn timer and the game time limit, the lobby SHALL say in one line what the chosen value does, to the host and to guests.

#### Scenario: Turn timer
- **WHEN** the turn timer is 90 seconds
- **THEN** the lobby says each turn lasts up to 90 seconds and the game finishes it after that, without buying anything

#### Scenario: Timer off
- **WHEN** the host turns the turn timer off
- **THEN** the lobby says players can take as long as they want

#### Scenario: Time limit
- **WHEN** the time limit is 60 minutes
- **THEN** the lobby says the richest player wins when 60 minutes are over

#### Scenario: Change refused
- **WHEN** the server refuses a change
- **THEN** the line still describes the value in force
