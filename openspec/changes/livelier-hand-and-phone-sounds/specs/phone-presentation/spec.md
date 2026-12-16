# phone-presentation Specification Delta

## ADDED Requirements

### Requirement: Only the actions that matter now
Hand SHALL show only the actions the player can take at that moment, with the next step as the largest button in the same place. A button that has just changed SHALL ignore taps for half a second.

#### Scenario: Landed on an unowned place
- **WHEN** Ben lands on Sampaloc
- **THEN** Hand shows its card and price with Buy and Don't buy, and no Roll dice or End turn

#### Scenario: Waiting
- **WHEN** it is Ana's turn
- **THEN** Ben's Hand says it is Ana's turn, what Ana is doing and that Ben can offer Ana a trade, with no Roll dice or End turn

#### Scenario: Tap during a change
- **WHEN** Ben taps at the moment Roll dice turns into Buy
- **THEN** nothing is bought

#### Scenario: Paused
- **WHEN** the host pauses the game
- **THEN** Hand says the game is paused and shows no turn actions

### Requirement: Drawn card on the phone
When a player draws a card, their own phone SHALL show it as a drawn card with its deck, its text and what happened because of it, until they close it or the turn ends. Release cards keep their own pop-up.

#### Scenario: Fee card
- **WHEN** Ana draws a Tsismis card that costs ₱500
- **THEN** Ana's phone shows the card and that she paid ₱500

#### Scenario: Sent to Presinto
- **WHEN** the card sends Ana to Presinto
- **THEN** the card stays readable after the turn passes, until Ana closes it or 10 seconds go by

#### Scenario: Other phones
- **WHEN** Ana draws a card
- **THEN** no other phone shows the card, and the board shows it as today

#### Scenario: Reload
- **WHEN** Ana reloads after drawing
- **THEN** the card does not come back

### Requirement: Presinto on the phone
While a player is in Presinto, their Hand SHALL look different from a normal turn and SHALL show the tries used out of three and each way out they can use.

#### Scenario: Second try
- **WHEN** Ana's turn starts with one try used
- **THEN** Hand shows Presinto, one of three tries used, Roll for doubles and Pay ₱500

#### Scenario: Not enough cash
- **WHEN** Ana has less than ₱500
- **THEN** paying is greyed with the reason, and rolling is offered

#### Scenario: Getting out
- **WHEN** Ana rolls doubles
- **THEN** the phone says Ana is out of Presinto and moves by that roll, without another roll

#### Scenario: Waiting in Presinto
- **WHEN** it is another player's turn
- **THEN** Ana's phone says she is in Presinto and still collects rent

### Requirement: Money received
When a player receives rent, their own phone SHALL say who paid, how much and for which place.

#### Scenario: Rent
- **WHEN** Ana pays Ben ₱350 for Sampaloc
- **THEN** Ben's phone says Ana paid ₱350 rent for Sampaloc, and it leaves by itself

#### Scenario: Other phones
- **WHEN** Ana pays Ben rent
- **THEN** no other phone shows this notice

#### Scenario: Reconnecting
- **WHEN** Ben's phone reconnects after the payment
- **THEN** the notice does not show again

### Requirement: The phone stays awake during a game
Where the browser allows it, a phone SHALL stay awake while a game is running and its page is in view.

#### Scenario: Long wait
- **WHEN** it is not a player's turn for five minutes on the live game
- **THEN** their screen does not turn off

#### Scenario: Not possible
- **WHEN** the browser does not allow it or refuses
- **THEN** the game works as before and no error shows

#### Scenario: Game over
- **WHEN** the game ends
- **THEN** the phone may sleep again

## MODIFIED Requirements

### Requirement: Touch feedback
Every button SHALL respond visibly within 100 milliseconds of a press. A press on a button that cannot be used right now SHALL show a refusal wiggle and SHALL NOT send an action. Touch targets SHALL be at least 44 pixels in each direction.

#### Scenario: Pressing a button
- **WHEN** a player presses End turn
- **THEN** the button visibly presses in at once and the action is sent once

#### Scenario: Pressing a disabled button
- **WHEN** a player presses Build while the colour has uneven houses
- **THEN** the button wiggles and no build is sent

#### Scenario: Rapid repeated taps
- **WHEN** a player taps Buy 5 times quickly
- **THEN** one purchase is made

### Requirement: Dice reveal
When a player rolls, their phone SHALL show the Roll control shaking for about 1.2 seconds before two large drawn dice land on the rolled values, with their total. The phone's dice SHALL land with the board's. The phone SHALL NOT need anything from the board screen for this.

#### Scenario: Roll reveal
- **WHEN** a player presses Roll and the server accepts it
- **THEN** the phone shakes the control and then shows the two dice landing on the rolled values

#### Scenario: No board connected
- **WHEN** a player rolls while no board screen is open
- **THEN** the phone still reveals the dice after its own short shake

#### Scenario: Roll refused
- **WHEN** the server refuses the roll
- **THEN** the shake stops and the phone shows the reason, with no dice values

### Requirement: Turn signal
When a player's turn starts, their phone SHALL show a large "It's your turn!" sign with their vehicle for about 2.5 seconds on any tab, SHALL light the screen edge, and SHALL vibrate briefly where the device allows it. The sign SHALL NOT block taps, and on a tablet it SHALL be below the turn buttons, where the screen is free. The phone SHALL play the turn sound unless sounds are off on that phone.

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
