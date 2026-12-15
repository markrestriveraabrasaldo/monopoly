## MODIFIED Requirements

### Requirement: Start a new game
The system SHALL let the board, or the host from their phone, end a game in progress so everyone can start a new one, SHALL confirm first, and SHALL tell every phone who started the new game. Every phone still in the room SHALL then be invited to the new game without scanning.

#### Scenario: The host starts a new game from the phone
- **WHEN** the host taps New game in Host controls (or "Start a new game" while waiting for rolls) and confirms
- **THEN** the game ends without a winner, every phone says "<host> (host) started a new game" and offers to join it, and the board opens the new lobby

#### Scenario: The board starts a new game
- **WHEN** someone taps New game on the board twice during a game
- **THEN** the game ends without a winner, every phone says the board started a new game and offers to join it, and the board shows the new lobby

#### Scenario: A screen left open from before an update
- **WHEN** a phone or board still running an older version of the page connects
- **THEN** the server tells it to reload, and it reloads once and rejoins its seat

#### Scenario: A player who is not the host asks for a new game
- **WHEN** a player who is not the host sends a new-game request
- **THEN** it is refused and the game carries on

## ADDED Requirements

### Requirement: Rematch after a game
After a game ends, the host from their phone or anyone at the board SHALL be able to start a rematch. It SHALL open one new room on the board and invite every player of the finished game who was not removed and did not leave.

#### Scenario: The host asks for a rematch
- **WHEN** the host taps "Play again with everyone" after the game
- **THEN** the board opens a new lobby, the host's phone joins it, and every other phone is asked whether to join

#### Scenario: Pressed twice
- **WHEN** the host and the board both start a rematch, or one is pressed twice
- **THEN** only one new room is opened and everyone is invited to it

#### Scenario: Someone else tries
- **WHEN** a phone that is not the host's asks for a rematch, or any phone tries to send an invitation
- **THEN** it is refused and nobody is invited

#### Scenario: The new room cannot be created
- **WHEN** the board cannot reach the server
- **THEN** the board says so and offers to try again, and no phone is invited
