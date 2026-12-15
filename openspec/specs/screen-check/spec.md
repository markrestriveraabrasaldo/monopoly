# screen-check Specification

## Purpose
Defines the board's Screen check: what it measures and shows about the screen it runs on, so a slow TV can be understood without knowing its model.

## Requirements

### Requirement: Screen check panel
The board's Settings SHALL offer a Screen check showing, in plain words, the browser and version, the screen size, how smoothly animations are running, the current motion, and why the motion last changed. It SHALL be readable in a photo taken from across a room.

#### Scenario: Board that reduced itself
- **WHEN** someone opens Screen check after the board switched to Simple
- **THEN** it says the board switched because the screen was slow, and the frames per second it measured

#### Scenario: Board running well
- **WHEN** the board has stayed on Full without trimming
- **THEN** it says the animations are running smoothly

#### Scenario: Nothing measured yet
- **WHEN** Screen check is opened before any animation has played
- **THEN** it says nothing has been measured yet and offers Run test

#### Scenario: Browser hides a detail
- **WHEN** the browser does not provide one of the details
- **THEN** that line says it is not available and the others still show

### Requirement: Running a test
Screen check SHALL offer a test of about 5 seconds that plays typical animations and reports the result, without changing the game or the motion level.

#### Scenario: Test finishes
- **WHEN** someone presses Run test
- **THEN** the panel shows the frames per second and says smooth, a little slow or too slow

#### Scenario: Pressed again while running
- **WHEN** Run test is pressed while a test is running or a game moment is playing
- **THEN** no second test starts and the panel says to wait

### Requirement: Nothing private, nothing sent
Screen check SHALL show no player names, cash, room address or codes, and SHALL NOT send its results to the server or any other service.

#### Scenario: Safe to photograph
- **WHEN** Screen check is open during a game
- **THEN** the panel holds nothing that could let someone join or control the room

#### Scenario: Opened from a phone
- **WHEN** a player looks for Screen check on their phone
- **THEN** it is not offered, and no message a phone can send opens it or runs the test
