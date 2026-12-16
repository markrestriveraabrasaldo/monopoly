# phone-presentation Specification Delta

## ADDED Requirements

### Requirement: Phones in step with the board
After a roll every phone SHALL keep showing the game as it was before the roll until the token has arrived on the board, so a phone never shows first where the token lands. Meanwhile it SHALL say who rolled what and to watch the board, and the turn buttons SHALL wait and say why. Phones SHALL time this themselves with the board's own timings, for at most 5 seconds. Actions without a roll SHALL show at once. Clocks SHALL NOT wait. With motion Off nothing SHALL wait.

#### Scenario: A roll
- **WHEN** a player rolls and lands on a property for sale
- **THEN** Buy appears on their phone when the token has arrived on the board, not before

#### Scenario: Other phones
- **WHEN** another player rolls
- **THEN** this phone says what they rolled and to watch the board, and nothing about where they land until the token is there

#### Scenario: Impatient taps
- **WHEN** a player presses a turn button while their token is moving
- **THEN** nothing is sent and the phone says to wait for the token

#### Scenario: The board is off or slow
- **WHEN** no board screen is open, or it is slower than usual
- **THEN** the phone goes on by itself after the usual time

#### Scenario: Back after being away
- **WHEN** a phone reconnects or is looked at again while a token is moving
- **THEN** it shows the current game at once

## MODIFIED Requirements

### Requirement: Dice reveal
When a player rolls, their phone SHALL show the Roll control shaking for about 1.2 seconds before showing the dice values. The phone's dice SHALL land with the board's. The phone SHALL NOT need anything from the board screen for this.

#### Scenario: Roll reveal
- **WHEN** a player presses Roll and the server accepts it
- **THEN** the phone shakes the control and then shows the two dice values

#### Scenario: No board connected
- **WHEN** a player rolls while no board screen is open
- **THEN** the phone still reveals the dice after its own short shake

#### Scenario: Roll refused
- **WHEN** the server refuses the roll
- **THEN** the shake stops and the phone shows the reason, with no dice values

### Requirement: Turn signal
When a player's turn starts, their phone SHALL show a large "It's your turn!" sign with their vehicle for about 2.5 seconds on any tab, SHALL light the screen edge, and SHALL vibrate briefly where the device allows it. The sign SHALL NOT block taps, and on a tablet it SHALL be below the turn buttons, where the screen is free. Phones SHALL be silent.

#### Scenario: Turn starts
- **WHEN** it becomes a player's turn
- **THEN** their phone shows the sign and the lit edge, and vibrates once with two short buzzes

#### Scenario: Device cannot vibrate
- **WHEN** the phone does not support vibration or has it turned off
- **THEN** the visual signal still shows and no error appears

#### Scenario: Not a new turn
- **WHEN** the player rolls again after doubles, or their phone reconnects during their turn
- **THEN** the sign does not show again and the phone does not vibrate

#### Scenario: On a tablet
- **WHEN** a turn starts on a screen at least 600 wide and 700 high
- **THEN** the sign shows in the lower part of the screen and covers none of the turn buttons
