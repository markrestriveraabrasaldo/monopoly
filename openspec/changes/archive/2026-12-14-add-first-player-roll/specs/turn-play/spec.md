## MODIFIED Requirements

### Requirement: Turn order
The system SHALL fix a turn order when the game starts from an opening roll that each player makes from their phone (two server-decided dice), highest total first, never rolling for a player unless the host chooses to, and SHALL show each player's roll and place until the first roll of the game. The system SHALL allow only the player whose turn it is to roll, buy, decline, or end the turn. Players who are out of the game SHALL be skipped.

#### Scenario: Highest opening roll goes first
- **WHEN** the host starts a game and the players tap Roll on their phones and roll 2, 11 and 6
- **THEN** the player who rolled 11 goes first, then 6, then 2, and the board shows each player's dice and place while each phone says where the player's roll put them

#### Scenario: The phone shows only the dice
- **WHEN** the players are rolling for the first turn
- **THEN** each phone shows two big dice, a Roll button and one line saying what to do, and the dice shake and land on the player's roll

#### Scenario: The last roll and the turn order
- **WHEN** the last player rolls and that settles who goes first
- **THEN** their dice finish rolling and land first, then every phone shows "You go first!" or "You go 2nd" (and so on) with everyone's place and roll, and goes on to the game when the player taps "Let's play" or after 8 seconds

#### Scenario: A player who does not roll
- **WHEN** a player has not rolled, however long it has been
- **THEN** nothing is rolled for them, the board says who it is waiting for, and after 15 seconds the host's phone says who hasn't rolled and offers "Roll for them and continue" or "Start a new game"

#### Scenario: The host rolls for them
- **WHEN** the host chooses "Roll for them and continue" and confirms
- **THEN** the server rolls for everyone still waiting and the history says the host rolled for them

#### Scenario: Only the host chooses
- **WHEN** a player who is not the host waits for others to roll
- **THEN** their phone never offers to roll for others or start a new game, and the server refuses such a request from them

#### Scenario: Rolling twice
- **WHEN** a player who has already rolled this round, or who is not in a tie, sends a roll
- **THEN** the roll is refused and nothing changes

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

## ADDED Requirements

### Requirement: Start a new game
The system SHALL let the board, or the host from their phone, end a game in progress so everyone can start a new one, SHALL confirm first, and SHALL tell every phone who started the new game and to scan the new QR code.

#### Scenario: The host starts a new game from the phone
- **WHEN** the host taps New game in Host controls (or "Start a new game" while waiting for rolls) and confirms
- **THEN** the game ends without a winner, every phone says "<host> (host) started a new game" and to scan the new QR code, and the board opens a new game with its QR code

#### Scenario: The board starts a new game
- **WHEN** someone taps New game on the board twice during a game
- **THEN** the game ends without a winner, every phone says the board started a new game, and the board shows the new game's QR code

#### Scenario: A screen left open from before an update
- **WHEN** a phone or board still running an older version of the page connects
- **THEN** the server tells it to reload, and it reloads once and rejoins its seat

#### Scenario: A player who is not the host asks for a new game
- **WHEN** a player who is not the host sends a new-game request
- **THEN** it is refused and the game carries on
