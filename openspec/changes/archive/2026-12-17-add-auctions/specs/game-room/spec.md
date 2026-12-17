# game-room Specification Delta

## MODIFIED Requirements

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

### Requirement: Settings carry over to a rematch
The new lobby SHALL start with the finished game's turn timer, time limit, auction, sound and music settings, and its host SHALL be able to change them before the start.

#### Scenario: Same settings
- **WHEN** a rematch follows a game with no turn timer and a playlist
- **THEN** the new lobby has no turn timer and the same playlist

#### Scenario: Wrong settings
- **WHEN** a room is created with a setting that is not allowed
- **THEN** it is refused and no room is created
