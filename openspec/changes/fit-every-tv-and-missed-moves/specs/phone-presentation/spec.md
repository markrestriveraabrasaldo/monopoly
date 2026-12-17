## MODIFIED Requirements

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
- **THEN** it shows the current game at once, without waiting for the token

### Requirement: Pop-ups stay out of the way
Pop-ups SHALL take no taps, SHALL leave the turn buttons free, and SHALL leave after 6 seconds, or 9 for this player's own. The Hand screen SHALL then keep the latest four under "What happened".

#### Scenario: A lot at once
- **WHEN** more happens than fits
- **THEN** at most three pop-ups show, and what happened to this player is never pushed out by what happened to others

#### Scenario: Busy on another tab
- **WHEN** a player is on Properties, Trade or Options
- **THEN** only what happened to them pops up

#### Scenario: Just connected
- **WHEN** a phone opens or reloads the game, or was away for more than 90 seconds
- **THEN** nothing old pops up

#### Scenario: Back after a short drop
- **WHEN** a phone loses its connection for a few seconds while something happens
- **THEN** what it missed pops up once and is listed under "What happened"

### Requirement: Money received
When a player receives rent, their own phone SHALL say who paid, how much and for which place.

#### Scenario: Rent
- **WHEN** Ana pays Ben ₱350 for Sampaloc
- **THEN** Ben's phone says Ana paid ₱350 rent for Sampaloc, and it leaves by itself

#### Scenario: Other phones
- **WHEN** Ana pays Ben rent
- **THEN** no other phone shows this notice

#### Scenario: Reconnecting
- **WHEN** Ben's phone reconnects after it showed the notice, or reloads
- **THEN** the notice does not show again

#### Scenario: Paid while away
- **WHEN** Ana pays while Ben's phone has no connection for a few seconds
- **THEN** the notice shows once when it is back
