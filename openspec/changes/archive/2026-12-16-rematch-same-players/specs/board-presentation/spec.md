## ADDED Requirements

### Requirement: Answers in the rematch lobby
In a rematch lobby the board SHALL show each invited player's answer: in, deciding or not this time. It SHALL say who still has to answer on their phone and that only new players scan. An invitation SHALL NOT hold a seat or stop the host from starting.

#### Scenario: Different answers
- **WHEN** Ben is in, Ana has not answered and Carla said no
- **THEN** the board shows Ben as "In", Ana as "Deciding" and Carla dimmed as "Not this time", says "2 are in", asks Ana to answer on their phone, and says "New player? Scan" over the QR code

#### Scenario: Someone never answers
- **WHEN** two players are in, Ana never answers, and the host starts
- **THEN** the game starts without Ana, and Ana's phone says it has started

#### Scenario: New players fill the room
- **WHEN** eight players are in and an invited player is not
- **THEN** the board shows the eight seats, and the invited player's phone says the room is full
