## ADDED Requirements

### Requirement: Invited players in the lobby
In a rematch lobby the board SHALL show who has joined, who was invited and has not joined yet, and that invited players use their phones and only new players scan. An invitation SHALL NOT hold a seat or stop the host from starting.

#### Scenario: Waiting for answers
- **WHEN** Mark has joined and Ben and Ana were invited
- **THEN** the board shows Mark's seat, "Ben: rematch?" and "Ana: rematch?", tells them to look at their phones, and says "New player? Scan"

#### Scenario: Starting without someone
- **WHEN** two players have joined and an invited player has not answered
- **THEN** the host can start the game

#### Scenario: New players fill the room
- **WHEN** eight players have joined and an invited player has not
- **THEN** the board shows the eight seats and no open invitation
