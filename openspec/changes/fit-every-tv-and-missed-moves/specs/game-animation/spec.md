## MODIFIED Requirements

### Requirement: Catching up
When events arrive faster than they can be shown, the board SHALL queue them in order and play them faster, and SHALL NOT skip a move because the screen is slow. When it is far behind, a walk MAY become one move from its start to its end. After any queue is finished, the board SHALL show exactly the current public state.

#### Scenario: Slow TV
- **WHEN** a TV is still playing one roll when the next roll and its card arrive
- **THEN** it plays the dice, the walk, the card and where the card leads, faster than usual, and skips none of them

#### Scenario: Burst of events
- **WHEN** 30 events arrive within 1 second
- **THEN** the board plays them in order at a higher speed and ends on the same positions, owners and buildings as the current public state

#### Scenario: Events out of step with the board
- **WHEN** an event refers to a square, player or position that does not match what the board is showing
- **THEN** the board drops its queue, shows the current public state and continues from there

### Requirement: Recovery after refresh
A board that is opened or refreshed SHALL show the current public state immediately and SHALL NOT replay events from before. A board that loses its connection, or whose page is hidden, for up to 90 seconds SHALL play what it missed, and its history SHALL list it. After a longer gap it SHALL show the current public state at once.

#### Scenario: Refresh mid-animation
- **WHEN** the board is refreshed while a token is moving
- **THEN** the reloaded board shows the token on its final square with no replay

#### Scenario: Short connection drop
- **WHEN** the board's connection drops just before a roll and is back a few seconds later
- **THEN** the board plays the dice, the walk and what happened there, and the history lists them

#### Scenario: Hidden page
- **WHEN** the board's page is hidden during a roll and shown again within 90 seconds
- **THEN** the board goes on from where it was and plays the roll

#### Scenario: Reconnect after a long gap
- **WHEN** the board reconnects after more than 90 seconds
- **THEN** it shows the current state at once and animates only events that arrive afterwards

#### Scenario: Nothing private in a replay
- **WHEN** a board or phone gets the events it missed
- **THEN** they are the same public events every screen got, with no other player's cash or offers

### Requirement: Winner celebration
When the game ends, the board SHALL celebrate the winner: bunting, fireworks and confetti, and the crowned winner's vehicle leading every vehicle one lap of the squares in play order. A plate naming the winner and a pill with the reason SHALL appear early and stay above the moving vehicles. The vehicles SHALL then park and honk, and podium cards with drawn medals and the final standings SHALL follow, all within 15 seconds.

#### Scenario: Last one standing
- **WHEN** a bankruptcy leaves Mark as the only player
- **THEN** the board shows the celebration with "Mark wins!" and "Last one standing", Mark's vehicle leads the parade wearing the crown, and the podium shows Mark 1st

#### Scenario: Time limit
- **WHEN** the game ends at the time limit and Ana has the highest net worth
- **THEN** the reason pill says "Richest when time ran out" and the podium shows each remaining player's net worth

#### Scenario: Tie
- **WHEN** two players share the win
- **THEN** the plate says "It's a tie!", names both, and both vehicles wear crowns

#### Scenario: Board opened after the game ended
- **WHEN** the board is refreshed, or reconnects more than 90 seconds after the end
- **THEN** it shows the plate and the results at once with no parade and no confetti

#### Scenario: Connection lost at the end
- **WHEN** the board's connection is gone for a few seconds when the game ends
- **THEN** the celebration plays once it is back

#### Scenario: Two players
- **WHEN** a two-player game ends
- **THEN** the podium shows 1st and 2nd and no empty 3rd place
