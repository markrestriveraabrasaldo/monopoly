## ADDED Requirements

### Requirement: Result screen on phones
When the game ends, every phone SHALL show a result screen with the final standings and the player's own row highlighted. The winner's phone SHALL celebrate with their crowned vehicle and show their place and net worth with a one-line explanation. Every other phone SHALL show a calmer screen naming the winner, the player's own place and why, and that the host can start a new game from the board.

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

### Requirement: Going-out screen on phones
A player who goes bankrupt SHALL see on their phone that they are out of the game, why, where their properties and cash went, and that they can keep watching. They SHALL have no game actions left.

#### Scenario: Bankrupt player's phone
- **WHEN** Ben goes bankrupt owing Mark
- **THEN** Ben's phone says "Sira na! You're out of the game", that he could not pay what he owed Mark, that his 3 properties went to Mark, and that he can keep watching

#### Scenario: Out player tries to act
- **WHEN** a player who is out sends any game action
- **THEN** the action is refused and their phone still shows the going-out screen

### Requirement: Trade result on phones
When a trade completes, each trader's phone SHALL show a "KASUNDUAN!" card with what they gave and what they got, and every other phone SHALL show a short note of who traded which properties and cards, with "+ cash" when cash was included and never the amount.

#### Scenario: Trader's card
- **WHEN** Ana's trade with Mark completes
- **THEN** Ana's phone shows the card with what she gave, what she got, and any fee with its reason, and she closes it with "Got it"

#### Scenario: Non-trader's note
- **WHEN** Ana's trade with Mark completes
- **THEN** Joy's phone shows a short note naming the properties that moved and "+ cash" without an amount, and it disappears on its own

#### Scenario: Card does not block play
- **WHEN** it is a trader's turn while their trade card is still open
- **THEN** their turn actions remain available below or after closing the card, and no action is lost
