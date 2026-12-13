## MODIFIED Requirements

### Requirement: Sound effects on the board
The board screen SHALL play a short, cheerful sound for dice, token movement, payments, purchases, buildings, cards, Huli Ka!, a turn change, a player joining, the start of the game and the winner. Phones SHALL NOT play sound. Sounds SHALL be made for this game or carry a licence that allows their use.

#### Scenario: Roll with sound on
- **WHEN** sound is on and a player rolls
- **THEN** the board plays the dice sound

#### Scenario: Joining and starting
- **WHEN** sound is on and a player joins the lobby, or the host starts the game
- **THEN** the board plays the join sound, or the start fanfare

#### Scenario: Phones stay silent
- **WHEN** any game event happens
- **THEN** no phone plays a sound for it

#### Scenario: Skipped animations
- **WHEN** the board skips queued animations to catch up
- **THEN** the sounds for the skipped events are not played

## ADDED Requirements

### Requirement: Music on the board
The board screen SHALL play cheerful music made for this game on the start page, in the lobby and during the game, quieter than the effects, unless the room's music setting is off. When the host has set a YouTube playlist, the board SHALL play it through YouTube's embedded player instead, in a "Now playing" mini player beside the history that shows the song and artist, with Pause and Next song, and does not cover the board. The game SHALL NOT include or stream any other recorded music.

#### Scenario: Music in the lobby
- **WHEN** the board shows the lobby and music is on
- **THEN** the built-in music plays

#### Scenario: Music on the start page
- **WHEN** someone opens the start page and taps it
- **THEN** the built-in music plays, and the page has a Music button that turns it off and on

#### Scenario: Host's playlist plays
- **WHEN** the host sets a YouTube playlist and music is on
- **THEN** the built-in music stops and the board plays the playlist in its "Now playing" card

#### Scenario: Playlist that can't play
- **WHEN** the playlist is private, deleted, blocked or not allowed to play outside YouTube
- **THEN** the card says "This playlist can't play here" and the built-in music plays instead

#### Scenario: Host removes the playlist
- **WHEN** the host removes the playlist
- **THEN** the board goes back to the built-in music

### Requirement: Room music setting
Each room SHALL have a music setting that is on when the room is created, kept apart from the sound setting. The board and the host's phone SHALL each have a Music control, and the setting and playlist SHALL survive a refresh of either screen.

#### Scenario: Board turns music off
- **WHEN** someone taps Music on the board to turn it off
- **THEN** music stops, effects still play, and the host's control shows music as off

#### Scenario: Refresh keeps the playlist
- **WHEN** a playlist is set and the board is refreshed
- **THEN** the board plays the same playlist

### Requirement: Only the host sets the playlist
The system SHALL accept a playlist change only from the current host's phone, and a music on/off change only from the board or the host's phone. It SHALL refuse anything that is not a YouTube playlist id.

#### Scenario: Another player sets a playlist
- **WHEN** a player who is not the host sends a playlist
- **THEN** the server refuses it and the playlist is unchanged

#### Scenario: Board sets a playlist
- **WHEN** the board sends a playlist
- **THEN** the server refuses it

#### Scenario: Not a playlist link
- **WHEN** the host pastes a link that has no YouTube playlist in it
- **THEN** the phone says it needs a YouTube playlist link and nothing is sent

#### Scenario: Malformed id reaches the server
- **WHEN** a music message carries a playlist that does not match a YouTube playlist id
- **THEN** the server refuses it and the setting is unchanged

#### Scenario: Same value sent again
- **WHEN** a request sets music or the playlist to the value it already has
- **THEN** nothing changes and nobody is notified
