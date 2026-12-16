# game-sound Specification Delta

## ADDED Requirements

### Requirement: The host's link plays first
The board SHALL start the host's YouTube list with the song the link points to, or with the list's first song, and SHALL go on in the list's order. When that song is not allowed to play outside YouTube, the board and the host's phone SHALL say why another one plays. On every phone the player's buttons SHALL keep their labels inside.

#### Scenario: A link to one song
- **WHEN** the host pastes a link to one song
- **THEN** that song plays first, and YouTube's mix for it goes on afterwards

#### Scenario: A link to a YouTube Mix
- **WHEN** the host pastes a playlist link to a Mix that YouTube made from one song
- **THEN** that song plays first, and the Mix goes on in the order YouTube gives it that time

#### Scenario: A song inside a playlist
- **WHEN** the host pastes a link to a song in a playlist
- **THEN** that song plays first, and the rest of the playlist follows

#### Scenario: The song may not play here
- **WHEN** YouTube refuses the song in the host's link
- **THEN** the next one plays, and the board and the host's phone say why

#### Scenario: A bad song id
- **WHEN** a music message carries a song that is not a YouTube video id
- **THEN** the server refuses it and the setting is unchanged

#### Scenario: A small phone
- **WHEN** the host's phone is 320 pixels wide
- **THEN** Back, Pause and Next each show their whole label

### Requirement: Music goes on after a spoken tip
When a television stops the YouTube video because the tutorial or a tip speaks, the board SHALL start it again when the voice is done. Music that someone paused SHALL stay paused.

#### Scenario: The TV stopped it
- **WHEN** a tip speaks and the TV stops the song for it
- **THEN** the song goes on after the tip

#### Scenario: The host paused it
- **WHEN** the host paused the song before the tip
- **THEN** it stays paused after the tip

### Requirement: Sound without a click
A song that only needs time to load SHALL NOT be muted. The board SHALL mute a YouTube song only when the browser blocks its sound or no song starts for 10 seconds. After someone has used the page, the board SHALL then turn the sound on by itself, and ask for a tap only where the browser refuses that.

#### Scenario: A slow TV
- **WHEN** the host sets or changes the YouTube link and the song needs several seconds to start
- **THEN** it starts with sound, and nobody has to press anything on the TV

#### Scenario: The browser refuses sound
- **WHEN** the browser stops the song as soon as its sound is turned on
- **THEN** it plays muted, and the board and the host's phone say that a tap on the board turns the sound on

### Requirement: Music goes on from screen to screen
When the board changes between the QR page, the tutorial and the game, the host's YouTube list SHALL go on at the same song and the same second, in the same order. A short pause while the next screen loads the song is allowed.

#### Scenario: The game starts
- **WHEN** the host starts the game while a YouTube song plays on the QR page
- **THEN** the game goes on with that song where it was, and Next plays the song that was next

#### Scenario: The host had paused it
- **WHEN** the song was paused when the screen changed
- **THEN** it stays paused, and Play goes on where it was

#### Scenario: Another link
- **WHEN** the host sets another link, or sets the same one again after switching to the game's own music
- **THEN** it starts from its beginning
