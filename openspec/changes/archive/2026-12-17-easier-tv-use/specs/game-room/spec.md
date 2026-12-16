# game-room Specification Delta

## ADDED Requirements

### Requirement: Cancelling from the QR page
While players are joining, the board SHALL offer a way back to the start page. With players seated it SHALL ask first. Confirming SHALL close the room, delete its data at once and tell every phone that the game was cancelled. Only the board SHALL be able to do this, and only before the game starts.

#### Scenario: Nobody has joined
- **WHEN** someone presses Back to start page and no player is seated
- **THEN** the start page opens without a question

#### Scenario: Players are waiting
- **WHEN** someone presses it with 3 players seated
- **THEN** the board asks whether to cancel, says 3 players have joined, and Keep waiting is the chosen button

#### Scenario: Cancelled
- **WHEN** someone confirms
- **THEN** the start page opens, each phone says the game was cancelled on the TV, the QR code stops working and the game is not offered as the last game

#### Scenario: The host starts at the same moment
- **WHEN** the game has already started when the cancel arrives
- **THEN** the game goes on and the board shows it

#### Scenario: Not the board
- **WHEN** a phone sends the cancel message
- **THEN** it is refused and the lobby is unchanged

#### Scenario: No connection
- **WHEN** the board is offline when someone confirms
- **THEN** it stays on the QR page and says it could not cancel

#### Scenario: A rematch is cancelled
- **WHEN** the board cancels a rematch lobby
- **THEN** players who have not answered yet are told the rematch was cancelled
