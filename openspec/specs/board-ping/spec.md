# board-ping Specification

## Purpose
Defines how the current player points at their own token or a property on the shared board from their phone: what the board shows, who may ping, and how often.

## Requirements

### Requirement: Pinging the board
The system SHALL let the current player point at their own token or at a property's card from their phone, and the board SHALL mark that place for about 3 seconds in the player's colour with their name. A ping SHALL NOT change the game, be saved, or appear in the history.

#### Scenario: Finding a token
- **WHEN** the current player presses Find my token
- **THEN** the rest of the board dims, the square their token is on is outlined, and a small sign with their vehicle points at it and says it is theirs

#### Scenario: Showing a property
- **WHEN** the current player presses Show on board on Cubao's card
- **THEN** the rest of the board dims, Cubao is outlined, and a small sign with the player's vehicle, name and "Cubao" points at it from the middle of the board

#### Scenario: Looking without pinging
- **WHEN** a player opens a property's card and presses nothing else
- **THEN** the board shows nothing

#### Scenario: Simple motion or animations off
- **WHEN** a ping arrives while the board uses Simple motion or animations are off
- **THEN** the place is marked with a still outline and the sign, without moving

#### Scenario: Board refreshes
- **WHEN** the board reloads after a ping
- **THEN** the ping is not shown again

### Requirement: Who may ping and how often
The server SHALL accept a ping only from the current player while the game is being played and not paused, and at most once every 2 seconds. Phones SHALL say why a ping is not available.

#### Scenario: Not their turn
- **WHEN** a player sends a ping on someone else's turn
- **THEN** it is refused, the board shows nothing, and their phone says they can ping on their turn

#### Scenario: Pinging too fast
- **WHEN** the current player pings twice within 2 seconds
- **THEN** the second is refused and the first keeps showing

#### Scenario: Invalid place
- **WHEN** a ping names a square that does not exist or is not a property
- **THEN** it is refused and the board shows nothing

#### Scenario: Paused, finished or watching
- **WHEN** a ping is sent while the game is paused or over, or by a player who is out, or by the board
- **THEN** it is refused
