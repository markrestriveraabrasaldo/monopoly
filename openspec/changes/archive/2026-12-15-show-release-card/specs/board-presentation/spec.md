## ADDED Requirements

### Requirement: Release card badge
The board SHALL show a badge with the release card's logo on the card of each player who holds one, with the words "Release card", or "2 release cards" for two. With 5 to 8 players the badge SHALL show the logo, and the number when there are two. The badge SHALL fit inside the player's card at 1920 by 1080 and 1280 by 720.

#### Scenario: A player gets one
- **WHEN** Ana draws a release card
- **THEN** the badge appears on Ana's card on the TV

#### Scenario: It changes hands
- **WHEN** Ana trades the release card to Ben
- **THEN** the badge leaves Ana's card and appears on Ben's

#### Scenario: Nobody holds one
- **WHEN** no player holds a release card
- **THEN** no badge is shown

#### Scenario: A full room
- **WHEN** 8 players are in the game and one of them holds both cards
- **THEN** the badge fits beside their signs without covering their name or count
