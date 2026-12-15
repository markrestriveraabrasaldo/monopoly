## ADDED Requirements

### Requirement: Start page
The start page SHALL show the game's title as on the board, what the game is, how to play in three steps and a picture of the game, and SHALL fit a television without scrolling. Movement on it SHALL stop for anyone who asked their device for reduced motion.

#### Scenario: A newcomer reads the page
- **WHEN** the start page opens
- **THEN** it says to open it on a TV, to scan to join with a phone, and to buy and trade

#### Scenario: Small screens
- **WHEN** the page opens on a laptop, a 4:3 screen or a phone
- **THEN** no button, text or picture covers another, except the phone drawn over the board's corner

### Requirement: Last champion
The start page SHALL name who won the last finished game shown in this browser, with their final worth when there was one winner. A game closed before it ended SHALL NOT change it.

#### Scenario: After a finished game
- **WHEN** a game ends with a winner and the start page opens in the same browser
- **THEN** it shows the winner's nickname and final worth

#### Scenario: A shared win
- **WHEN** two players share the win
- **THEN** both are named and no amount is shown
