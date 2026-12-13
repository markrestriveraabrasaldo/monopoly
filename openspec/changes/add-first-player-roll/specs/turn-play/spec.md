## MODIFIED Requirements

### Requirement: Turn order
The system SHALL fix a turn order when the game starts from an opening roll of two server-decided dice per player, highest total first, and SHALL show each player's roll and place until the first roll of the game. The system SHALL allow only the player whose turn it is to roll, buy, decline, or end the turn. Players who are out of the game SHALL be skipped.

#### Scenario: Highest opening roll goes first
- **WHEN** the host starts a game and the players roll 2, 11 and 6
- **THEN** the player who rolled 11 goes first, then 6, then 2, and the board shows each player's dice and place while each phone says where the player's roll put them

#### Scenario: Tie re-rolled
- **WHEN** two players tie on their opening roll
- **THEN** only those two roll again, and the higher re-roll takes the earlier place

#### Scenario: Tie that never breaks
- **WHEN** tied players keep tying for 5 rounds
- **THEN** they keep the order they joined in and the game starts without waiting

#### Scenario: Play passes to the next player
- **WHEN** a player ends their turn
- **THEN** the next player in turn order who is still in the game becomes the current player and every screen shows it

#### Scenario: Action out of turn
- **WHEN** a player who is not the current player sends a roll, buy, decline or end-turn action
- **THEN** the action is refused with a "not your turn" message and the game is unchanged
