# game-room Specification Delta

## MODIFIED Requirements

### Requirement: Joining the lobby
The system SHALL let a phone that opens a valid join link take a seat while the room is in the lobby by giving a nickname and choosing a token. The first player to take a seat SHALL become the host. A room SHALL take at most 6 players.

#### Scenario: Player joins
- **WHEN** a phone submits a valid nickname and a free token for a room in the lobby
- **THEN** the player is seated, the board shows their nickname and token, and the phone shows the lobby

#### Scenario: First player becomes host
- **WHEN** the first player takes a seat in a room
- **THEN** that player is marked as host on the board and sees the host controls on their phone

#### Scenario: Ninth player refused
- **WHEN** a phone tries to join a lobby that is already full with 6 players
- **THEN** the join is refused, the phone says "This game is full. Six players is the most.", and the player list is unchanged

#### Scenario: The QR page when full
- **WHEN** the sixth player joins
- **THEN** the QR page shows "Players (6/6)", no free seats, and says the game is full

#### Scenario: A saved game with more players
- **WHEN** a game that started with 8 players before this change is loaded
- **THEN** it plays on with all 8
