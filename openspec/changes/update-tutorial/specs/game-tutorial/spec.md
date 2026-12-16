# game-tutorial Specification Delta

## ADDED Requirements

### Requirement: The tour covers auctions, help and the settings
The tour SHALL explain auctions and how to bid, passing the host, the help button, the phone's own sounds, and the game settings in the lobby. Each line SHALL show the game's own screen with an example of what it says.

#### Scenario: Auctions
- **WHEN** the narrator explains auctions
- **THEN** the board shows an example auction of a place nobody bought, and then the example phone shows the highest bid with a bid button ringed

#### Scenario: Game settings
- **WHEN** the narrator explains the game settings
- **THEN** the example phone shows the lobby with the turn timer, the time limit and auctions, without the buttons of a running game

#### Scenario: Help in the language of the tour
- **WHEN** the tour is in Taglish and the narrator explains the help button
- **THEN** the example phone shows the button in Taglish, with the words the narrator says

#### Scenario: A recording is missing
- **WHEN** the recording of one of these lines cannot load
- **THEN** its caption is shown and the tour goes on
