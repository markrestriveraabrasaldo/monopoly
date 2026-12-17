## ADDED Requirements

### Requirement: A card and its place fit every TV
When a card is shown together with the place it led to, every word of the card, the place's name, its owner, the amount and who pays SHALL be visible, with nothing cut or covered, from 960x540 to 3840x2160.

#### Scenario: Small TV with long names
- **WHEN** a player with a 15-letter name pays another such player double rent after a card, on a 960x540 TV with 8 players
- **THEN** the card's words, the place, the owner, the amount and the yellow line all show in full

#### Scenario: Old square-shaped screen
- **WHEN** the same happens at 1024x768
- **THEN** everything shows in full

#### Scenario: No card
- **WHEN** a player lands on a place without a card
- **THEN** the sign looks as it did before
