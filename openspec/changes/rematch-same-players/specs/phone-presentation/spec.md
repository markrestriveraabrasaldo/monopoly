## ADDED Requirements

### Requirement: Invitation to a rematch
After a game, the host's phone SHALL offer "Play again with everyone". Once a rematch starts, every other invited phone SHALL say who wants it, what the player keeps, and offer "Join the rematch" and "Not this time", above the results.

#### Scenario: Deciding
- **WHEN** Mark starts a rematch
- **THEN** Ben's phone says "Mark wants a rematch!", that Ben keeps their name and vehicle, and shows both choices

#### Scenario: Not this time
- **WHEN** Ana taps "Not this time"
- **THEN** that phone keeps showing the results, says they can still join until the game starts, and nobody has to wait for them

#### Scenario: A phone that was asleep
- **WHEN** a phone reconnects to the finished game after the rematch was started
- **THEN** it shows the invitation

#### Scenario: A removed player
- **WHEN** a player was removed from the finished game or left it
- **THEN** their phone gets no invitation
