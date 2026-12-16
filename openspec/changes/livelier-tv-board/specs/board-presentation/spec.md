# board-presentation Specification Delta

## ADDED Requirements

### Requirement: Between turns
While nobody has rolled in a turn, the centre SHALL show up to two players who are one place away from a full colour and which place they need, under the turn banner.

#### Scenario: One away
- **WHEN** Ana owns Malate and Pasay and nobody owns Cubao
- **THEN** the centre says Ana needs Cubao to complete Mango

#### Scenario: Nobody is close
- **WHEN** no player is one place away
- **THEN** the centre shows the title and turn banner as today

#### Scenario: Dice roll
- **WHEN** the player rolls
- **THEN** the line gives way to the dice

#### Scenario: No cash
- **WHEN** the line is shown
- **THEN** it says nothing about who can afford the place

### Requirement: Turn clock warning
For the last 10 seconds of a turn, the turn clock SHALL turn red and grow, with a soft tick each second when sound is on.

#### Scenario: Almost out of time
- **WHEN** 10 seconds are left
- **THEN** the clock turns red and the board says whose time is running out

#### Scenario: Another roll
- **WHEN** the player earns another roll and the timer restarts
- **THEN** the warning goes away

#### Scenario: Timer off or paused
- **WHEN** the turn timer is off, or the game is paused
- **THEN** no warning shows and nothing ticks

### Requirement: Vehicles beside the name
Vehicles on a square SHALL NOT cover its name or its owner badge.

#### Scenario: One vehicle
- **WHEN** Ben stands on Sampaloc
- **THEN** the name Sampaloc can be read in full

#### Scenario: Full square
- **WHEN** 8 vehicles stand on one square
- **THEN** the name can still be read and each vehicle can be told apart

### Requirement: Final turn and rejoin card
The board SHALL announce the final turn with a large sign that says the richest player wins after it, and SHALL keep the rejoin card small enough to leave at least half of that row to the history, without making its code smaller.

#### Scenario: Time is up
- **WHEN** the game time limit is reached
- **THEN** the sign says this is the final turn and why

#### Scenario: Rejoining
- **WHEN** a player scans the code from where they sit
- **THEN** it works as before

#### Scenario: Last turn after doubles
- **WHEN** the player on the final turn rolls doubles
- **THEN** the sign does not appear a second time

### Requirement: Board settings for a remote
Every control in the board's settings SHALL be at least 48 pixels high at 1920 by 1080, and Motion SHALL say in one line what each choice does.

#### Scenario: Pointing with a remote
- **WHEN** someone opens Settings on the TV
- **THEN** every control can be pointed at and pressed, and none is cut off

#### Scenario: Smaller screen
- **WHEN** the board is 1280 by 720
- **THEN** all settings can be reached without covering the turn banner
