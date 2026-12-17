# game-persistence Specification

## Purpose

Makes a game survive the things that go wrong in a living room: refreshed tabs, dropped Wi-Fi, server restarts and double taps, and makes sure a room's data is deleted when it is over.

## Requirements

### Requirement: Save after every action
The system SHALL store the full game state durably on the server after every accepted action, before telling any client that the action succeeded.

#### Scenario: Server restarts mid-game
- **WHEN** the server restarts between two turns
- **THEN** the game resumes with the same positions, owners, cash, decks, timers and current player as before the restart

#### Scenario: Save fails
- **WHEN** the state cannot be stored for an action
- **THEN** the action is reported as failed with a "try again" message, and no client is shown the action as having happened

### Requirement: Reopening the board
The system SHALL let the device that created the room reopen the board from its board link at any time before the room is deleted, and SHALL show the current game. The board link SHALL contain a secret that is different from the join code and is never shown in the QR.

#### Scenario: Board tab refreshed
- **WHEN** the board tab is refreshed or reopened from its board link
- **THEN** it shows the current game exactly where it is

#### Scenario: Join code cannot open the board
- **WHEN** someone uses the join code from the QR to request the board view of a started game
- **THEN** the request is refused

#### Scenario: Invalid board secret
- **WHEN** a board link with a wrong secret is opened
- **THEN** it is refused and receives no game data

### Requirement: Each action counts once
The system SHALL apply an action at most once even if the client sends it more than once, and SHALL answer a repeat with the result of the first.

#### Scenario: Double tap on Buy
- **WHEN** a phone sends the same buy action twice because of a double tap or a retry
- **THEN** the price is deducted once and the property is bought once

#### Scenario: Double tap on Roll
- **WHEN** a phone sends the same roll action twice
- **THEN** the dice are rolled once and the token moves once

#### Scenario: Simultaneous conflicting actions
- **WHEN** two different actions that cannot both succeed arrive at nearly the same time
- **THEN** the server applies the first to arrive and refuses the other, and the state stays consistent

### Requirement: Clocks ignore outages
The system SHALL NOT count time during which the server was unavailable against the turn timer or the game clock.

#### Scenario: Outage during a turn
- **WHEN** the server is unavailable for one minute during a player's turn and then recovers
- **THEN** the turn timer and the game clock continue from the values they had when the outage began

#### Scenario: Turn is not auto-played because of an outage
- **WHEN** the server recovers after an outage longer than the turn timer
- **THEN** the current player's turn is not finished automatically on recovery

### Requirement: Automatic reconnection
The system SHALL have phones and the board reconnect on their own after a dropped connection and refresh their view from the server's saved state. A page that was away for up to 90 seconds SHALL also get the public events it missed, once. An action without an answer for about 3 seconds SHALL make the phone check its connection, connect again if it is dead, and send the same action again; the server SHALL count it once.

#### Scenario: Wi-Fi drops for everyone
- **WHEN** every device loses its connection for a short time and then regains it
- **THEN** each device reconnects without the player doing anything and shows the current game

#### Scenario: Stale view after reconnecting
- **WHEN** a phone reconnects after missing several actions and sends an action based on its old view
- **THEN** the server checks the action against the current state and refuses it if it is no longer valid

#### Scenario: A roll without an answer
- **WHEN** a player rolls and their phone's connection has died without a word
- **THEN** within a few seconds the phone connects again by itself, shows the roll and where it led, and the roll counts once

#### Scenario: Slow answer
- **WHEN** the server's answer is late but the connection still works
- **THEN** the phone keeps its connection, and the action counts once

#### Scenario: A number the room does not know
- **WHEN** a page says it last got a state that the room no longer keeps or never sent
- **THEN** it gets the current state and no events

### Requirement: Data kept and logs
The system SHALL store for a room only nicknames, token choices, seat secrets and game state, and SHALL delete all of it when the room is deleted. Logs SHALL NOT contain nicknames, join codes, board secrets, seat secrets or transfer codes.

#### Scenario: Room deletion removes everything
- **WHEN** a room is deleted
- **THEN** no nickname, seat or game state from that room can be retrieved by any link

#### Scenario: Error is logged without secrets
- **WHEN** an error is logged for a room
- **THEN** the log entry identifies the room only by a non-secret identifier and contains no nickname, code or secret

#### Scenario: One room cannot read another
- **WHEN** a device seated in one room requests data using another room's identifier
- **THEN** the request is refused

### Requirement: Games saved on the 36-square board
The system SHALL move a game saved on the 36-square board to the 40-square board the first time its room is loaded, matching squares by place. Tokens, owners, buildings, mortgages, debts, a purchase waiting for an answer and an open trade SHALL stay with the same named places, and cash, cards and the turn SHALL be unchanged. New places SHALL start unowned.

#### Scenario: A game carries on
- **WHEN** a room saved with a token on Quiapo and houses on Forbes Park is loaded after the update
- **THEN** the board shows the token on Quiapo and the houses on Forbes Park, and the same player has the turn

#### Scenario: Loaded again
- **WHEN** a game that was already moved is loaded again
- **THEN** nothing moves a second time

#### Scenario: Old page still open
- **WHEN** a phone or board still running the old version connects
- **THEN** it is asked to refresh and cannot act until it does

### Requirement: Saved games use the new amounts
A game saved before the rents and house costs changed SHALL carry on with its cash, places, houses and mortgages unchanged, and SHALL use the new rents and house costs from then on. A page opened before the change SHALL be told to refresh before it can act.

#### Scenario: Houses built before the change
- **WHEN** a saved game with 2 houses on Forbes Park is reopened after the change
- **THEN** the 2 houses are still there, and selling one gives ₱500

#### Scenario: An old phone page
- **WHEN** a phone page from before the change connects
- **THEN** it is asked to refresh, and it cannot build at an old price

### Requirement: Continuing the last game from the start page
The start page SHALL offer "Continue last game" with the players' nicknames when this browser showed the board of a game that has at least one player, has not ended and was last seen less than 24 hours ago. Choosing it SHALL reopen the same board. The record SHALL stay in that browser.

#### Scenario: The TV's browser was closed
- **WHEN** the start page opens in the browser that showed an unfinished game
- **THEN** it offers "Continue last game" with the players' names, and choosing it shows the same room with the same QR code

#### Scenario: Nothing to continue
- **WHEN** the last game ended, was closed for a new one, had no players or was last seen over 24 hours ago, or the stored record is damaged
- **THEN** the button is not shown and a new game can be started

#### Scenario: Another device
- **WHEN** someone opens the start page on a device that never showed that board
- **THEN** it offers no game and shows no nicknames
