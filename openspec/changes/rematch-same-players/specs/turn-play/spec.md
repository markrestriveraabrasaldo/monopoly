## MODIFIED Requirements

### Requirement: Start a new game
The system SHALL let the board, or the host from their phone, end a game in progress so everyone can start a new one, SHALL confirm first, and SHALL tell every phone who started the new game. The host SHALL choose between playing again with everyone, which invites the same players, and a new game for a different group, which everyone joins with the new QR code. The board's own button SHALL always do the latter.

#### Scenario: The host plays again with everyone in the middle of a game
- **WHEN** the host taps "New game with same players" in Host controls and confirms
- **THEN** the game ends without a winner, every other phone is invited to the next one, and the board opens the rematch lobby

#### Scenario: The host starts a new game from the phone
- **WHEN** the host taps "New game with a new QR code" in Host controls (or "Start a new game" while waiting for rolls) and confirms
- **THEN** the game ends without a winner, every phone says "<host> (host) started a new game" and to scan the new QR code, and the board opens a new game with its QR code

#### Scenario: The board starts a new game
- **WHEN** someone taps "New game with a new QR code" in the board's settings twice during a game
- **THEN** the game ends without a winner, every phone says the board started a new game, and the board shows the new game's QR code

#### Scenario: A screen left open from before an update
- **WHEN** a phone or board still running an older version of the page connects
- **THEN** the server tells it to reload, and it reloads once and rejoins its seat

#### Scenario: A player who is not the host asks for a new game
- **WHEN** a player who is not the host sends a new-game request
- **THEN** it is refused and the game carries on

## ADDED Requirements

### Requirement: The host starts a rematch
The host, and only the host, SHALL be able to start a rematch from their phone, after a game or during one. It SHALL open one new room with the host already in it and invite every other player of that game who was not removed and did not leave.

#### Scenario: After a game
- **WHEN** the host taps "Play again with everyone" on the result screen
- **THEN** the board opens the rematch lobby, the host's phone is in it as host, and every other phone is asked whether to join

#### Scenario: Changing their mind
- **WHEN** the host taps "New game with same players" during a game and then "Keep playing"
- **THEN** nothing changes and nobody is told

#### Scenario: Asked from the board
- **WHEN** someone presses "New game with same players" in the board's settings during a game
- **THEN** the board says the host must answer on their phone, the host's phone asks whether to end this game and play again, and the game goes on until the host says yes

#### Scenario: Asked from the board while the host is offline
- **WHEN** the host's phone is offline
- **THEN** the board's button cannot be pressed and the board says why

#### Scenario: Pressed twice
- **WHEN** the host's phone sends the request twice
- **THEN** only one new room is opened and each player is invited once

#### Scenario: Someone else tries
- **WHEN** a phone that is not the host's, or the board, asks for a rematch
- **THEN** it is refused, nobody is invited and the game is unchanged

#### Scenario: The TV already opened another game
- **WHEN** someone pressed New game on the board after the game ended, and the host then asks for a rematch
- **THEN** it is refused, and the phone says to scan the QR code on the board

#### Scenario: The new room cannot be created
- **WHEN** the server cannot create the new room
- **THEN** the host's phone says so and can try again, nobody is invited, and a running game carries on

#### Scenario: The host's phone is gone after the game
- **WHEN** the game has ended and the host has been disconnected for 2 minutes
- **THEN** the next connected player becomes host and their phone offers "Play again with everyone"
