# test-sandbox Specification

## Purpose

A local page where people who work on the game can play any moment of it at once, on any screen size, without playing a whole game.

## Requirements

### Requirement: Any moment on request
The sandbox SHALL list the moments of the game by group and play a chosen one on a real board and real phones, using the game's own rules and server.

#### Scenario: One tap
- **WHEN** the tester chooses "Bankrupt to a player"
- **THEN** the board and phones load a game in which it is about to happen, it happens, and the page says in plain words what to look for

#### Scenario: Another one while it plays
- **WHEN** the tester chooses another moment before the first one is over
- **THEN** the first one stops and only the new one plays

#### Scenario: A step is refused
- **WHEN** the rules or the server refuse a step
- **THEN** the page says which step failed and why

### Requirement: Nothing is missing
Every kind of game event, every card and every kind of place SHALL be in at least one moment of the list.

#### Scenario: A new card without a moment
- **WHEN** a card is added to the game and the list does not play it
- **THEN** the tests fail and name the card

### Requirement: Any screen
The tester SHALL be able to choose the size of the board and of each phone, which players' phones show, how many players there are, long names and the motion level, and to open the same game on a real TV or phone on the Wi-Fi.

#### Scenario: Small screens
- **WHEN** the tester chooses a 960x540 TV and a 320x568 phone
- **THEN** both pages are drawn at exactly that size, made smaller only to fit the page

#### Scenario: A real phone
- **WHEN** a phone on the same Wi-Fi scans a player's code
- **THEN** it shows that player's phone in the test game

### Requirement: The page looks for problems
The sandbox SHALL list page errors, parts outside the screen and cut-off text after each moment, with the moment and the size, and SHALL be able to play every moment in a row.

#### Scenario: Nothing found
- **WHEN** a moment has no problem
- **THEN** the page says so

#### Scenario: Cut-off text
- **WHEN** a text is wider than its box on a phone
- **THEN** the list names the text, the screen and the moment

### Requirement: Free tools
The tester SHALL be able to choose the next dice and the next card, set a player's cash, give or take a place, choose whose turn it is and move the clock.

#### Scenario: Bad input
- **WHEN** a tool is given something that does not exist, such as a die of 7
- **THEN** it is refused and the game stays as it was

### Requirement: Only on this computer
The sandbox SHALL NOT be part of the preview or live game.

#### Scenario: The live game
- **WHEN** someone opens the sandbox's address or sends its requests to a deployed game
- **THEN** they get the normal start page, and the requests are refused as not found
