# board-presentation Specification Delta

## ADDED Requirements

### Requirement: Clocks redraw only themselves
The turn clock and the game clock on the board SHALL count down without redrawing the board, the squares, the vehicles or the player cards.

#### Scenario: A second passes
- **WHEN** the turn clock goes from 0:45 to 0:44
- **THEN** only the clock's numbers change on the screen

#### Scenario: The last seconds
- **WHEN** the turn clock reaches the last seconds
- **THEN** it still turns red and ticks, as before

### Requirement: Time left to raise cash
When the player on turn is short of cash and the turn timer runs, the board SHALL say how long they have to raise it and for whom, for example "Ana has 0:52 to raise ₱1,120 for Ben".

#### Scenario: Timer on
- **WHEN** Ana owes Ben ₱1,120 with ₱300 and 52 seconds left
- **THEN** the board says "Ana has 0:52 to raise ₱1,120 for Ben"

#### Scenario: Timer off
- **WHEN** the turn timer is off
- **THEN** the board says "Ana must raise ₱1,120 for Ben", without a time
