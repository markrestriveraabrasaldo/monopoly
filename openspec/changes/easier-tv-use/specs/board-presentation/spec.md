# board-presentation Specification Delta

## ADDED Requirements

### Requirement: Text stays inside placards
Text SHALL stay inside its placard, whatever the number of players, and also while a song plays. The song's box SHALL sit beside the history so the placards keep their height. With 5 to 8 players, or when it is long, the line saying what the current player is doing SHALL be a few words without the name, such as "Buy Pasay?", so it stays large enough to read. A long name on the turn sign SHALL be written smaller instead of running over the card beside it.

#### Scenario: A full table with a song
- **WHEN** 8 players are in and the host's playlist is playing
- **THEN** the current player's name, signs and what they are doing all fit inside their placard, and no other placard is covered

## MODIFIED Requirements

### Requirement: Player placards without cash
The board SHALL show one placard per player with their token, nickname, how many properties they own, the sets they own in, and their status (current turn, detained, offline, out). While the game is in progress a placard SHALL NOT show, count or hint at that player's cash.

#### Scenario: Placard contents
- **WHEN** a game with 4 players is in progress
- **THEN** the board shows 4 placards, the current player's is highlighted, and none contains a cash amount

#### Scenario: Eight players
- **WHEN** a game has 8 players, each with a 16-character nickname
- **THEN** all 8 placards fit on the screen without overlapping and each nickname is readable

#### Scenario: Cash stays off the board
- **WHEN** any player's cash changes during the game
- **THEN** nothing on the board screen shows that player's balance before or after the change

#### Scenario: After the game ends
- **WHEN** the game has ended
- **THEN** placards may show each remaining player's final cash and net worth
