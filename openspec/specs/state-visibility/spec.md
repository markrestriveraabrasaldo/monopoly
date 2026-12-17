# state-visibility Specification

## Purpose

Sets out which information each phone and the shared board screen may receive, so that a player's cash and private dealings stay on their own phone while everyone can follow the public game.

## Requirements

### Requirement: Secret cash
The system SHALL send a player's cash balance only to that player's own device while the game is in progress. It SHALL NOT be included in anything sent to the board or to other players' devices, including error messages.

#### Scenario: Player sees their own cash
- **WHEN** a player's phone receives the game state
- **THEN** it includes that player's own cash balance

#### Scenario: Other phones do not receive it
- **WHEN** any other player's phone receives the game state
- **THEN** it contains no cash balance for anyone but its own player

#### Scenario: The board does not receive it
- **WHEN** the board screen receives the game state
- **THEN** it contains no player's cash balance

#### Scenario: Asking for another player's cash
- **WHEN** a device requests another player's cash balance or private state
- **THEN** the request is refused and no balance is returned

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

### Requirement: Public event history
The system SHALL keep a running history of public events (rolls, moves, purchases, rent and tax payments with their amounts, cards drawn, buildings, mortgages, completed trades without cash amounts, detentions, pauses, removals, bankruptcies) and show it on the board, newest first. Every player an entry is about SHALL start a line of their own, with a thin line between entries.

#### Scenario: Rent appears in the history
- **WHEN** a player pays rent
- **THEN** the history shows who paid and how much on one line, and who got it and for which property on the next

#### Scenario: Who goes first
- **WHEN** the game starts
- **THEN** the history lists the players in turn order, one line each, with what they rolled

#### Scenario: History holds no secrets
- **WHEN** any event is added to the history
- **THEN** it contains no cash balance, no trade cash amount, no seat secret and no join or transfer code

### Requirement: Reveal at game end
The system SHALL reveal every remaining player's cash and net worth to all screens only once the game has ended.

#### Scenario: Totals shown at the end
- **WHEN** the game ends
- **THEN** the board and every phone show each remaining player's cash and net worth

#### Scenario: No reveal before the end
- **WHEN** the game is paused or waiting for a disconnected player
- **THEN** cash and net worth remain hidden from other players and the board

### Requirement: Private cash and dealings
The system SHALL send to each phone, and only to that phone, its player's private information: cash, the contents of a trade offer they are party to, and seat transfer codes they issued as host.

#### Scenario: Another phone cannot receive it
- **WHEN** a connection for one seat requests the private information of another seat
- **THEN** the request is refused

### Requirement: Plans are private
The system SHALL send a player's plans, and which of them were skipped and why, only to that player's own phone. The board and other phones SHALL learn of a plan only when it has happened.

#### Scenario: Someone else looks
- **WHEN** Ben has planned two houses and Carla's phone or the board receives the game
- **THEN** it has nothing about Ben's plans

#### Scenario: Skipped plan
- **WHEN** Ben's plan is skipped because Ben is short of cash
- **THEN** no other device learns that there was a plan or that Ben was short
