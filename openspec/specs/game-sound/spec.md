# game-sound Specification

## Purpose

Sets out the sound effects played on the shared board screen, the room's sound setting, and who may change it, so a room hears one set of sounds and can silence them.

## Requirements

### Requirement: Sound effects on the board
The board screen SHALL play a short, cheerful sound for dice, token movement, payments, purchases, buildings, cards, Huli Ka!, a turn change, a player joining, the start of the game and the winner. Phones SHALL play only the sounds listed under "Sounds on phones". Sounds SHALL be made for this game or carry a licence that allows their use.

#### Scenario: Roll with sound on
- **WHEN** sound is on and a player rolls
- **THEN** the board plays the dice sound

#### Scenario: Joining and starting
- **WHEN** sound is on and a player joins the lobby, or the host starts the game
- **THEN** the board plays the join sound, or the start fanfare

#### Scenario: Phones stay silent
- **WHEN** dice roll, a token moves or a house is built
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
Each room SHALL have a music setting that is on when the room is created, kept apart from the sound setting. The board and the host's phone SHALL each have a Music control, and the setting and playlist SHALL survive a refresh of either screen. With music off, the game's own tune SHALL stop, and a YouTube playlist SHALL stay on the screen and play without sound.

#### Scenario: Board turns music off
- **WHEN** someone turns music off on the board
- **THEN** no music is heard, effects still play, and the host's control shows music as off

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

### Requirement: Choosing how loud the board is
The board's Settings and the host's phone SHALL each show two volumes, one for game sounds (effects and the voice) and one for music (the game's tune or YouTube). Each goes from Off to 10 in steps and starts at 5, which is as loud as before. A change SHALL be heard at once, show on both screens, and stay after a refresh and in a rematch. Only the board and the host may change them.

#### Scenario: Quieter music only
- **WHEN** the host or the board turns music down
- **THEN** the song gets quieter without stopping or starting over, and game sounds stay as loud as they were

#### Scenario: Music off and on again
- **WHEN** music is turned down to Off while a YouTube song plays, and then up again
- **THEN** the player stays on the screen and the song goes on without sound, both screens say that music is off, and the sound comes back without starting the song over

#### Scenario: With a remote
- **WHEN** someone uses a TV remote in Settings
- **THEN** left and right move between quieter and louder of the same volume, and OK changes it by one step

#### Scenario: A phone in the hand
- **WHEN** the host taps or drags on the bars
- **THEN** the volume goes to that bar

#### Scenario: A level that does not exist
- **WHEN** a message carries a level that is not a whole number from 1 to 10
- **THEN** the server refuses it and nothing changes

#### Scenario: Not the host
- **WHEN** a player who is not the host sends a level
- **THEN** the server refuses it and the level is unchanged

### Requirement: Effects heard over YouTube
While a YouTube song is heard, the board SHALL play its effects stronger than it does with the game's own tune, at every level, without distortion. The song SHALL keep its own volume. When the song is paused, muted or gone, the effects SHALL be as loud as before.

#### Scenario: A song plays
- **WHEN** a YouTube song is heard and a player rolls
- **THEN** the dice are clearly heard over the song, and the song does not get quieter

#### Scenario: The song is off
- **WHEN** music is off, paused or the game's own tune plays
- **THEN** the effects have the loudness of their own level

### Requirement: Sounds on phones
A phone SHALL play a sound of at most one second when its player's turn starts, when they get a trade offer and when they receive rent. Each phone SHALL have its own switch in Options, on at first and remembered on that phone. The same message SHALL always be visible too.

#### Scenario: Your turn
- **WHEN** Ben's turn starts
- **THEN** Ben's phone plays the turn sound once and no other phone does

#### Scenario: Switched off
- **WHEN** Ben turned sounds off on his phone
- **THEN** his phone plays nothing, still shows every sign, and other phones are unchanged

#### Scenario: Blocked or on silent
- **WHEN** the browser blocks sound or the phone is on silent
- **THEN** the game carries on and no error shows

#### Scenario: Reconnecting
- **WHEN** a phone reconnects with an old offer waiting
- **THEN** it plays no sound

#### Scenario: Several at once
- **WHEN** rent and an offer arrive within one second
- **THEN** one sound plays

### Requirement: A song gets one more try
When a YouTube song breaks while it is playing, the board SHALL play it again from the second it stopped. Only a second failure of the same song SHALL skip it. A song that can never play here SHALL be skipped at once, as before.

#### Scenario: Breaks once
- **WHEN** a song stops with a playback error after 48 seconds
- **THEN** the board plays the same song again from 48 seconds

#### Scenario: Breaks twice
- **WHEN** the same song fails again
- **THEN** the next song plays and the skip is listed

#### Scenario: Not allowed outside YouTube
- **WHEN** a song's owner blocks playing it outside YouTube
- **THEN** it is skipped at once, as before

### Requirement: Skipped songs are listed
The board's Settings SHALL list each song that was skipped or ended early in this visit, with its title, the second it stopped and the reason in plain words. The list SHALL be kept only on the board until it is reloaded.

#### Scenario: Looking after a game
- **WHEN** a song stopped twice at 0:48 and someone opens Settings on the board
- **THEN** it shows the song's title, "stopped at 0:48" and "YouTube could not keep playing it on this TV"

#### Scenario: Nothing skipped
- **WHEN** no song was skipped
- **THEN** Settings says "No songs were skipped"
