## MODIFIED Requirements

### Requirement: Result screen on phones
When the game ends, every phone SHALL show a result screen with the final standings and the player's own row highlighted. The winner's phone SHALL celebrate with their crowned vehicle and show their place and net worth with a one-line explanation. Every other phone SHALL show a calmer screen naming the winner, the player's own place and why, and that the host can call everyone to a rematch without scanning.

#### Scenario: Winner's phone
- **WHEN** Mark wins as the last player standing
- **THEN** Mark's phone shows "PANALO KA! Congrats, Mark!", "You finished 1st", his net worth explained as cash plus everything he owns, and the standings with his row highlighted

#### Scenario: Another player's phone
- **WHEN** Ana finished 2nd because she was the third player to go bankrupt
- **THEN** Ana's phone shows "PANALO! Mark wins!", "You finished 2nd", that she was the third to go bankrupt, the standings with her row highlighted, and no confetti

#### Scenario: Tie
- **WHEN** two players share the highest net worth at the time limit
- **THEN** both winners' phones celebrate and say they share the win, and every other phone names both

#### Scenario: Phone reconnects after the end
- **WHEN** a phone reconnects after the game has ended
- **THEN** it shows its result screen at once without replaying the confetti

#### Scenario: Reduce-motion phone
- **WHEN** the result screen shows on a phone set to reduce motion
- **THEN** no confetti falls and nothing bounces, and all the same words and standings show

## ADDED Requirements

### Requirement: Rematch screens fit every phone
Every rematch screen SHALL fit phones from 320 pixels wide, held upright or sideways, without scrolling sideways, with whole names and with buttons at least 44 pixels high.

#### Scenario: A small phone
- **WHEN** a rematch screen shows on a 320 by 568 phone, with names of 16 characters
- **THEN** nothing is cut off at the sides and every button can be tapped

#### Scenario: A phone held sideways
- **WHEN** the host is asked to confirm a rematch on a phone held sideways
- **THEN** the question and both buttons are visible

### Requirement: Invitation to a rematch
After a game, the host's result screen SHALL offer "Play again with everyone" and say what it does. Once a rematch starts, every invited phone SHALL say who wants it, what the player keeps, and offer "Yes, I'm in!" and "Not this time". The host's phone SHALL list every player's answer.

#### Scenario: Deciding
- **WHEN** Mark starts a rematch
- **THEN** Ben's phone shows "REMATCH!", that Mark is asking, that nobody scans and Ben keeps their name and vehicle, and both choices

#### Scenario: Not this time
- **WHEN** Ana taps "Not this time"
- **THEN** that phone says they are sitting this one out, that the TV shows it, and that they can still join until the game starts

#### Scenario: The host waits for answers
- **WHEN** Ben is in, Ana has not answered and Carla said no
- **THEN** Mark's phone shows "In", "Deciding" and "Not this time" beside their names, says 2 players are ready, and that Mark can start now or wait for Ana

#### Scenario: Not enough players
- **WHEN** nobody but the host is in
- **THEN** the host's phone says one more player is needed and the game cannot be started

#### Scenario: A phone that was asleep
- **WHEN** a phone reconnects to the finished game after the rematch was started
- **THEN** it shows the invitation

#### Scenario: A removed player
- **WHEN** a player was removed from the finished game or left it
- **THEN** their phone gets no invitation
