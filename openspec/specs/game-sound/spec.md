# game-sound Specification

## Purpose

Sets out the sound effects played on the shared board screen, the room's sound setting, and who may change it, so a room hears one set of sounds and can silence them.

## Requirements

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

#### Scenario: A song link instead of a playlist
- **WHEN** the host pastes a link to one YouTube song
- **THEN** the board plays YouTube's mix for that song

#### Scenario: Not a playlist or song link
- **WHEN** the host pastes text with no YouTube playlist or song link in it
- **THEN** the phone quotes what it received, says it needs a YouTube playlist or song link, and nothing is sent

#### Scenario: Malformed id reaches the server
- **WHEN** a music message carries a playlist that does not match a YouTube playlist id
- **THEN** the server refuses it and the setting is unchanged

#### Scenario: Same value sent again
- **WHEN** a request sets music or the playlist to the value it already has
- **THEN** nothing changes and nobody is notified

### Requirement: The host controls the playlist from the phone
The board SHALL start the host's playlist by itself, under the title "Marikina Medley". When the browser blocks sound, it SHALL play muted and say that a tap on the board turns the sound on. The host's phone SHALL show the song and artist the board plays, with Previous song, Play, Pause and Next song buttons that act on the board. Only the host may send these commands, and only the board may report what plays.

#### Scenario: Host skips a song
- **WHEN** the host taps Next song on the phone
- **THEN** the board plays the next song and the phone shows its title and artist

#### Scenario: Browser blocks sound on the board
- **WHEN** the board's browser won't start the playlist with sound
- **THEN** the board plays it muted and says "Tap the board to hear it", the host's phone says the same, and a tap on the board turns the sound on

#### Scenario: Another player sends a music command
- **WHEN** a player who is not the host sends play, pause or next
- **THEN** the server refuses it and the board does nothing

#### Scenario: A phone pretends to be the board
- **WHEN** a phone sends what is playing
- **THEN** the server refuses it

#### Scenario: Too-long song title
- **WHEN** a now-playing report carries a title or artist over 200 characters
- **THEN** the server refuses it

### Requirement: The host sets the board from the phone
The host's phone SHALL group its options into cards (Game, Board screen, Music, Players, You) and SHALL offer every board setting the board's own menu offers except full screen: sound effects, music and motion (Full, Simple or Off). A change made on either the phone or the board SHALL show on both. Other players' phones SHALL say that only the host can change these.

#### Scenario: Host turns motion down
- **WHEN** the host picks Simple motion on the phone
- **THEN** the board animates in its simple way and its own menu shows Simple

#### Scenario: A player who is not the host sends a motion change
- **WHEN** a player who is not the host sends a motion level
- **THEN** the server refuses it and the board is unchanged

#### Scenario: Not a motion level
- **WHEN** a motion message carries anything other than Full, Simple or Off
- **THEN** the server refuses it

### Requirement: Music makes room for the narrator
While the tutorial narrator or a tip is speaking on the board, the board's music SHALL play at a lower volume and SHALL return to its normal volume when the line ends. Sound effects SHALL keep playing as usual.

#### Scenario: Narrator speaks over music
- **WHEN** music is playing and a tutorial line starts
- **THEN** the music gets quieter for the length of the line and then returns to its normal volume

#### Scenario: Music is off
- **WHEN** the room's music is off and a tutorial line plays
- **THEN** no music starts

#### Scenario: Voice fails to load
- **WHEN** a line's audio cannot be played
- **THEN** the music stays at its normal volume and the caption still shows
