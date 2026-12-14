# game-sound Specification

## Purpose

Sets out the sound effects played on the shared board screen, the room's sound setting, and who may change it, so a room hears one set of sounds and can silence them.

## Requirements

### Requirement: Sound effects on the board
The board screen SHALL play a short sound for dice, token movement, payments, purchases, buildings, cards, Huli Ka! and a turn change. Phones SHALL NOT play sound. Sounds SHALL be made for this game or carry a licence that allows their use.

#### Scenario: Roll with sound on
- **WHEN** sound is on and a player rolls
- **THEN** the board plays the dice sound

#### Scenario: Phones stay silent
- **WHEN** any game event happens
- **THEN** no phone plays a sound for it

#### Scenario: Skipped animations
- **WHEN** the board skips queued animations to catch up
- **THEN** the sounds for the skipped events are not played

### Requirement: Room sound setting
Each room SHALL have a sound setting that is on when the room is created. The board and the host's phone SHALL each have a control that turns it off and on, and the setting SHALL survive a refresh of either screen.

#### Scenario: Host mutes
- **WHEN** the host turns sound off from their phone
- **THEN** the board stops playing sounds and both controls show sound as off

#### Scenario: Refresh keeps the setting
- **WHEN** sound is off and the board is refreshed
- **THEN** the board stays silent and its control shows sound as off

#### Scenario: Same value sent again
- **WHEN** a request sets sound to the value it already has
- **THEN** nothing changes and nobody is notified

#### Scenario: Malformed value
- **WHEN** a sound request carries a value that is not on or off
- **THEN** the server refuses it and the setting is unchanged

### Requirement: Only the host and the board may change sound
The system SHALL accept a change to the sound setting only from the board screen or the current host's phone.

#### Scenario: Another player tries to mute
- **WHEN** a player who is not the host sends a request to change the sound setting
- **THEN** the server refuses it and the setting is unchanged

#### Scenario: Join-link device tries to mute
- **WHEN** a device that has not taken a seat sends a request to change the sound setting
- **THEN** the server refuses it

#### Scenario: Host changes after a handover
- **WHEN** the host role passes to another player
- **THEN** the new host's phone can change the sound setting and the old host's cannot

### Requirement: Sound never blocks play
If the browser blocks audio or a sound fails to load, the game SHALL continue without it. The board SHALL show that sound is waiting for a tap when the browser has blocked it.

#### Scenario: Audio blocked by the browser
- **WHEN** the board is opened and nobody has clicked it yet
- **THEN** the game runs silently and the board shows a prompt to tap for sound

#### Scenario: Sound file missing
- **WHEN** one sound fails to load
- **THEN** its events animate silently, the other sounds still play and no error stops the board
