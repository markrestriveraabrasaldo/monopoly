# turn-play Specification Delta

## MODIFIED Requirements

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
- **WHEN** someone presses the button while the host's phone is closed, asleep or offline
- **THEN** the board says that the question is waiting on that phone, and the phone asks as soon as the host opens the game again

#### Scenario: The question gets lost
- **WHEN** someone presses the button and the room does not answer within 4 seconds
- **THEN** the board, which said at once that it is asking, says that the question did not reach the host and to press again

#### Scenario: Not answered yet
- **WHEN** the host opens another tab of the game, reloads the page or leaves the browser before answering
- **THEN** the question is still there when they look at the game again, and only their answer takes it away

#### Scenario: The host says no to the board
- **WHEN** the host answers the board's question with "Keep playing"
- **THEN** the question goes away, the game goes on and the board's settings say that the host wants to keep playing

#### Scenario: Another phone answers for the host
- **WHEN** a phone that is not the host's answers the board's question
- **THEN** the server refuses it and the question still waits

#### Scenario: The buttons after a press
- **WHEN** one of the two New game buttons in the board's settings is pressed
- **THEN** its message appears under both buttons, and the buttons and the panel keep their width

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
