## MODIFIED Requirements

### Requirement: Public board state
The system SHALL send to the board and to every phone the public state of the game: token positions, the current player, dice results, which player owns each property, buildings, mortgage marks, which release cards each player holds, detention status, timers, connection status and the host.

#### Scenario: Board shows ownership
- **WHEN** a player buys a property
- **THEN** the board and every phone show that player as its owner

#### Scenario: Who holds a release card
- **WHEN** a player draws a release card, uses it, trades it or goes out of the game
- **THEN** the board and every phone know who holds it now, or that nobody does

#### Scenario: Cash stays secret beside a release card
- **WHEN** any device receives which player holds a release card
- **THEN** it receives no cash balance and no offer contents of that player

#### Scenario: Board link is display-only
- **WHEN** the board's connection sends any game action
- **THEN** the action is refused and the game is unchanged

## ADDED Requirements

### Requirement: Private cash and dealings
The system SHALL send to each phone, and only to that phone, its player's private information: cash, the contents of a trade offer they are party to, and seat transfer codes they issued as host.

#### Scenario: Another phone cannot receive it
- **WHEN** a connection for one seat requests the private information of another seat
- **THEN** the request is refused

## REMOVED Requirements

### Requirement: Private hand
**Reason**: Who holds a release card becomes public, so players know who to trade with. The rest of the rule carries on as "Private cash and dealings".
**Migration**: None. Saved games already store who holds each card.
