# game-room Specification

## Purpose

Lets a group create a game room on a shared screen, join it from their phones by scanning a QR, set it up in a lobby, and start a game that is then closed to anyone else.

## Requirements

### Requirement: Room creation from the board screen
The system SHALL create a new room when the board page is opened without an existing room, and SHALL show a QR on the board that encodes that room's join link. The join link SHALL carry a long random code that cannot be guessed or enumerated.

#### Scenario: Board opens a new room
- **WHEN** a device opens the board page with no room
- **THEN** a room in the lobby state is created and the board shows its join QR and an empty player list

#### Scenario: Unknown join code
- **WHEN** a phone opens a join link whose code matches no room
- **THEN** the phone is told the room does not exist and no room is created

#### Scenario: Repeated bad join codes are slowed
- **WHEN** the same client submits many invalid join codes in a short time
- **THEN** further attempts from that client are delayed or refused for a cooling-off period

### Requirement: Joining the lobby
The system SHALL let a phone that opens a valid join link take a seat while the room is in the lobby by giving a nickname and choosing a token. The first player to take a seat SHALL become the host. A room SHALL take at most 6 players.

#### Scenario: Player joins
- **WHEN** a phone submits a valid nickname and a free token for a room in the lobby
- **THEN** the player is seated, the board shows their nickname and token, and the phone shows the lobby

#### Scenario: First player becomes host
- **WHEN** the first player takes a seat in a room
- **THEN** that player is marked as host on the board and sees the host controls on their phone

#### Scenario: Ninth player refused
- **WHEN** a phone tries to join a lobby that is already full with 6 players
- **THEN** the join is refused, the phone says "This game is full. Six players is the most.", and the player list is unchanged

#### Scenario: The QR page when full
- **WHEN** the sixth player joins
- **THEN** the QR page shows "Players (6/6)", no free seats, and says the game is full

#### Scenario: A saved game with more players
- **WHEN** a game that started with 8 players before this change is loaded
- **THEN** it plays on with all 8

### Requirement: Nickname and token rules
The system SHALL accept a nickname only if, after trimming surrounding whitespace, it is 1 to 16 characters long and is not already used in the room, compared case-insensitively. The system SHALL accept a token only if no other player in the room holds it.

#### Scenario: Valid nickname and token
- **WHEN** a player submits the nickname "Ana" and an unused token
- **THEN** both are accepted

#### Scenario: Blank or too long nickname
- **WHEN** a player submits a nickname that is empty, only whitespace, or longer than 16 characters
- **THEN** the join is refused with a message naming the rule and no seat is taken

#### Scenario: Duplicate nickname
- **WHEN** a player submits "ana" and another player in the room is already "Ana"
- **THEN** the join is refused with a "name already taken" message

#### Scenario: Token already taken
- **WHEN** two players pick the same token at nearly the same time
- **THEN** exactly one gets the token and the other is asked to pick again

### Requirement: Lobby settings
The system SHALL let the host, and only the host, set the turn timer (off, or a number of seconds, default 90) the game time limit (none, 30, 60, 90 or 120 minutes, default 90) and whether places nobody buys are auctioned (on or off, default on) while the room is in the lobby.

#### Scenario: Default time limit
- **WHEN** a room is created and the host changes nothing
- **THEN** the game time limit is 90 minutes and the lobby shows it

#### Scenario: Host changes a setting
- **WHEN** the host sets the time limit to 60 minutes in the lobby
- **THEN** every phone and the board show the new setting

#### Scenario: Non-host cannot change settings
- **WHEN** a player who is not the host sends a settings change
- **THEN** the change is refused and the settings are unchanged

#### Scenario: Invalid setting value
- **WHEN** the host sends a time limit that is not one of the allowed values, or an auction setting that is not on or off
- **THEN** the change is refused and the settings are unchanged

#### Scenario: Auctions explained
- **WHEN** the host or a guest looks at the auction setting
- **THEN** the lobby says that when a player doesn't buy a place, everyone can bid for it, or that it stays unowned when the setting is off

### Requirement: Lobby moderation
The system SHALL let the host, and only the host, rename or kick any other player while the room is in the lobby. A kicked player's seat, nickname and token SHALL be freed.

#### Scenario: Host kicks a player in the lobby
- **WHEN** the host kicks a player in the lobby
- **THEN** the player is removed from the list, their phone is told they were removed, and their token is free again

#### Scenario: Host renames a player
- **WHEN** the host renames a player to a nickname that passes the nickname rules
- **THEN** the board and that player's phone show the new nickname

#### Scenario: Non-host cannot kick
- **WHEN** a player who is not the host sends a kick or rename for another player
- **THEN** the request is refused and nothing changes

### Requirement: Starting and locking the room
The system SHALL let the host start the game when the lobby has 2 to 8 players. Starting SHALL lock the room: no new seats can be taken afterwards, and the join link SHALL no longer admit anyone who was not seated at the start. After the start, the join link SHALL only let a device ask to rejoin a seat whose player is currently disconnected (see `player-session`), and the board SHALL keep showing the join QR for that purpose.

#### Scenario: Host starts the game
- **WHEN** the host starts a lobby with 4 players
- **THEN** the game begins with a turn order, every player receives the starting cash, and the board switches from the QR to the game board

#### Scenario: Start with one player refused
- **WHEN** the host tries to start a lobby with only 1 player
- **THEN** the start is refused with a "need at least 2 players" message

#### Scenario: Non-host cannot start
- **WHEN** a player who is not the host sends a start request
- **THEN** the request is refused and the room stays in the lobby

#### Scenario: Join after start refused
- **WHEN** someone opens the join link, for example from a photo of the QR, after the game has started
- **THEN** they are told the game is in progress and are given no new seat and no view of the game; they see only the nicknames of currently disconnected players they may ask to rejoin as

### Requirement: Room expiry
The system SHALL delete a room, in any state, once 24 hours have passed with no action from any player, and SHALL delete its nicknames, seats and game state with it.

#### Scenario: Idle room is deleted
- **WHEN** a room has had no player action for 24 hours
- **THEN** the room and all data belonging to it are deleted

#### Scenario: Links to a deleted room stop working
- **WHEN** a phone or board opens a link to a deleted room
- **THEN** it is told the room no longer exists and no data from the old room is shown

#### Scenario: Activity keeps a room alive
- **WHEN** a player acts in a room 23 hours after the previous action
- **THEN** the 24-hour countdown starts again and the room is kept

### Requirement: Leaving a room that is gone
When the board screen cannot open its room, it SHALL say why and SHALL offer a button to the start page.

#### Scenario: The room was deleted
- **WHEN** the board opens a room that no longer exists
- **THEN** it says the room does not exist any more, offers "Go to the start page", and that game is no longer offered there

### Requirement: Joining a rematch without scanning
A phone that accepts an invitation SHALL join the new room in the same tab with the nickname and vehicle it had, and SHALL get a new seat secret. Each invitation SHALL work only for the player it was sent to and only until the new game starts.

#### Scenario: One tap
- **WHEN** Ben taps "Yes, I'm in!"
- **THEN** Ben is seated in the new lobby with the same name and vehicle, no new tab opens, and the TV shows Ben as joined

#### Scenario: The vehicle or name is taken
- **WHEN** a new player tries to take the name or vehicle of an invited player who has not said no
- **THEN** it is refused as taken, and they pick another

#### Scenario: Too late
- **WHEN** a phone accepts after the new game started or the room filled up
- **THEN** it says so and the new game is unchanged

#### Scenario: Nothing private is passed on
- **WHEN** an invitation is sent
- **THEN** it holds no cash, no seat secret and no board key

#### Scenario: Yes after no
- **WHEN** Carla said no, and then taps "Join after all" before the start
- **THEN** Carla is seated, with another vehicle or name to pick if theirs was taken meanwhile

#### Scenario: Answering for someone else
- **WHEN** a phone that was not invited, the host's phone or the board sends an answer
- **THEN** it is refused and no answer changes

#### Scenario: Only kept vehicles are left
- **WHEN** every vehicle is taken except those kept for undecided players, and a new player scans
- **THEN** the new player can take one, and an invited player who then says yes picks another or is told the room is full

### Requirement: Change a name or vehicle in the rematch lobby
Until the game starts, every player in a rematch lobby, the host included, SHALL be able to change their own nickname and vehicle from their phone. A player is recognised by their seat, never by their name or vehicle.

#### Scenario: A new name and vehicle
- **WHEN** Ben, who is in, picks the name Benjie and a free vehicle and saves
- **THEN** every screen shows Benjie with that vehicle, and Ben's old vehicle is free for others

#### Scenario: Taken by someone else
- **WHEN** Ben picks a name or vehicle that another player has, or that is kept for an undecided player
- **THEN** it is refused with the reason and nothing changes

#### Scenario: After the start
- **WHEN** a phone asks to change its name or vehicle after the game started
- **THEN** it is refused

### Requirement: Settings carry over to a rematch
The new lobby SHALL start with the finished game's turn timer, time limit, auction, sound and music settings, and its host SHALL be able to change them before the start.

#### Scenario: Same settings
- **WHEN** a rematch follows a game with no turn timer and a playlist
- **THEN** the new lobby has no turn timer and the same playlist

#### Scenario: Wrong settings
- **WHEN** a room is created with a setting that is not allowed
- **THEN** it is refused and no room is created

### Requirement: Cancelling from the QR page
While players are joining, the board SHALL offer a way back to the start page. With players seated it SHALL ask first. Confirming SHALL close the room, delete its data at once and tell every phone that the game was cancelled. Only the board SHALL be able to do this, and only before the game starts.

#### Scenario: Nobody has joined
- **WHEN** someone presses Back to start page and no player is seated
- **THEN** the start page opens without a question

#### Scenario: Players are waiting
- **WHEN** someone presses it with 3 players seated
- **THEN** the board asks whether to cancel, says 3 players have joined, and Keep waiting is the chosen button

#### Scenario: Cancelled
- **WHEN** someone confirms
- **THEN** the start page opens, each phone says the game was cancelled on the TV, the QR code stops working and the game is not offered as the last game

#### Scenario: The host starts at the same moment
- **WHEN** the game has already started when the cancel arrives
- **THEN** the game goes on and the board shows it

#### Scenario: Not the board
- **WHEN** a phone sends the cancel message
- **THEN** it is refused and the lobby is unchanged

#### Scenario: No connection
- **WHEN** the board is offline when someone confirms
- **THEN** it stays on the QR page and says it could not cancel

#### Scenario: A rematch is cancelled
- **WHEN** the board cancels a rematch lobby
- **THEN** players who have not answered yet are told the rematch was cancelled

### Requirement: Settings explain themselves
Beside the turn timer and the game time limit, the lobby SHALL say in one line what the chosen value does, to the host and to guests.

#### Scenario: Turn timer
- **WHEN** the turn timer is 90 seconds
- **THEN** the lobby says each turn lasts up to 90 seconds and the game finishes it after that, without buying anything

#### Scenario: Timer off
- **WHEN** the host turns the turn timer off
- **THEN** the lobby says players can take as long as they want

#### Scenario: Time limit
- **WHEN** the time limit is 60 minutes
- **THEN** the lobby says the richest player wins when 60 minutes are over

#### Scenario: Change refused
- **WHEN** the server refuses a change
- **THEN** the line still describes the value in force
