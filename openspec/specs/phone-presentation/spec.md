# phone-presentation Specification

## Purpose

Sets out how the phone screen looks and responds to touch: the same sign style as the board, lively but silent feedback, and private details that stay on the player's own phone.

## Requirements

### Requirement: Matching sign style
Phone screens SHALL use the same colours and lettering as the board. Each property the player owns SHALL appear as a sign-shaped card with its name, colour band, buildings, mortgage state and, for a district, its landmark picture.

#### Scenario: Owned district card
- **WHEN** a player owns Binondo with 1 house
- **THEN** their phone shows a Binondo sign card with its colour band, landmark and 1 house

#### Scenario: Player owns nothing
- **WHEN** a player owns no properties
- **THEN** their phone shows an empty state saying so, with no blank cards

#### Scenario: Small phone
- **WHEN** the phone screen is 320 pixels wide
- **THEN** every button and card is fully visible and no text is cut off

### Requirement: Touch feedback
Every button SHALL respond visibly within 100 milliseconds of a press. A press on a button that cannot be used right now SHALL show a refusal wiggle and SHALL NOT send an action. Touch targets SHALL be at least 44 pixels in each direction.

#### Scenario: Pressing a button
- **WHEN** a player presses End turn
- **THEN** the button visibly presses in at once and the action is sent once

#### Scenario: Pressing a disabled button
- **WHEN** a player presses Roll when it is not their turn
- **THEN** the button wiggles and no roll is sent

#### Scenario: Rapid repeated taps
- **WHEN** a player taps Buy 5 times quickly
- **THEN** one purchase is made

### Requirement: Dice reveal
When a player rolls, their phone SHALL show the Roll control shaking for about 1.2 seconds before showing the dice values. The phone SHALL NOT wait for the board screen.

#### Scenario: Roll reveal
- **WHEN** a player presses Roll and the server accepts it
- **THEN** the phone shakes the control and then shows the two dice values

#### Scenario: No board connected
- **WHEN** a player rolls while no board screen is open
- **THEN** the phone still reveals the dice after its own short shake

#### Scenario: Roll refused
- **WHEN** the server refuses the roll
- **THEN** the shake stops and the phone shows the reason, with no dice values

### Requirement: Private cash count
When the player's own cash changes, their phone SHALL count the balance up or down to the new amount. A phone SHALL NOT show or animate any other player's balance while the game is in progress.

#### Scenario: Paying rent
- **WHEN** a player pays 560 in rent
- **THEN** their own phone counts their balance down by 560

#### Scenario: Other players' cash
- **WHEN** another player's cash changes
- **THEN** this phone shows no balance and no count for that player

### Requirement: Turn signal
When a player's turn starts, their phone SHALL show a clear visual signal and vibrate briefly where the device allows it. Phones SHALL be silent.

#### Scenario: Turn starts
- **WHEN** it becomes a player's turn
- **THEN** their phone shows the turn signal and vibrates once

#### Scenario: Device cannot vibrate
- **WHEN** the phone does not support vibration or has it turned off
- **THEN** the visual signal still shows and no error appears

### Requirement: Calm mode on phones
On a phone set to reduce motion, press feedback SHALL be a plain colour change, the dice SHALL appear without shaking, and nothing SHALL bounce or wiggle.

#### Scenario: Reduce-motion phone rolls
- **WHEN** a player on a reduce-motion phone rolls
- **THEN** the dice values appear without a shake

#### Scenario: Reduce-motion phone, disabled button
- **WHEN** that player presses a button that cannot be used
- **THEN** the button shows a refusal colour and message without wiggling, and no action is sent
