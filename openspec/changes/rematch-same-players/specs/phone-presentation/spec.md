## ADDED Requirements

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
