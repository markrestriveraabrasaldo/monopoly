# game-tutorial Specification

## Purpose

Teaches people who have never played how the game works, with a spoken tour in Taglish or English that the host starts from the lobby, and spoken tips the first time something happens in a game.

## Requirements

### Requirement: Guided tour from the lobby
While the room is in the lobby, the host SHALL be able to start a guided tour that plays on the board. Each step SHALL spotlight one element of the board or phone, dim the rest, play a narrated line and show the same words as a caption. The tour SHALL have eight chapters in this order: the goal, your phone, your turn, properties and rent, special squares, money trouble, trading, how it ends. It SHALL use made-up example players and amounts, never real players' cash.

#### Scenario: Host starts the tour
- **WHEN** the host taps "Play tutorial" in the lobby
- **THEN** the board starts the first chapter, spotlights its first element and shows the caption of the line being spoken

#### Scenario: Spotlight follows the narrator
- **WHEN** the narrator explains Presinto
- **THEN** the Presinto square is lit, the rest of the board is dimmed, and the caption says what Presinto is and how to get out

#### Scenario: Finding your token
- **WHEN** the narrator explains Find my token and Show on board
- **THEN** the board shows an example ping at a made-up player's vehicle and keeps it up until the line ends

#### Scenario: Whose turn it is and what happened
- **WHEN** the narrator explains ending a turn
- **THEN** the sign saying whose turn it is and the history are both lit and not covered by the caption, and the history matches what the example game shows

#### Scenario: Rent a player cannot afford
- **WHEN** the narrator explains rent that is more than a player's cash
- **THEN** the drawn phone shows an example of how much is still needed, and then Pay rent once there is enough

#### Scenario: Tour ends
- **WHEN** the last line of the last chapter finishes
- **THEN** the board says the players are ready and that the host can start the game, and the lobby is shown again

#### Scenario: Tour during a game
- **WHEN** the host tries to start the tour while a game is in progress
- **THEN** the request is refused and the game is unchanged

### Requirement: The phone chapter on both screens
In the chapter about the phone, the board SHALL show a large phone with the game's own phone screens on it, filled with the example game, and spotlight the same tab or button the narrator is explaining, and every seated player's phone SHALL highlight that same tab or button at the same step.

#### Scenario: Explaining the Trade tab
- **WHEN** the narrator explains the Trade tab
- **THEN** the drawn phone on the board has its Trade tab lit and each player's phone highlights its own Trade tab

#### Scenario: Phone without a seat
- **WHEN** a device on the join link has not taken a seat
- **THEN** it shows the join screen and no highlight

### Requirement: Host controls the tour
Only the host SHALL be able to start, pause, resume, go to the next or previous chapter, stop the tour, and choose its language. Other phones SHALL show the current chapter and say that the host controls the tutorial. The host's controls SHALL be right above Start game in the lobby, also in a rematch's lobby, with an offer for new players when no tour is on. While a tour is playing or paused, Start game SHALL ask the host first. Starting the game SHALL end the tour at once.

#### Scenario: Host skips a chapter
- **WHEN** the host taps next chapter during chapter 3
- **THEN** the board stops the current line and starts chapter 4

#### Scenario: Host pauses
- **WHEN** the host taps pause
- **THEN** the voice and spotlight stop where they are and the board says the tutorial is paused, until the host resumes

#### Scenario: Player who is not the host
- **WHEN** a player who is not the host sends any tutorial command
- **THEN** the command is refused and the tour is unchanged

#### Scenario: Unknown command or chapter
- **WHEN** a tutorial message names a chapter, language or command that does not exist
- **THEN** it is refused and the tour is unchanged

#### Scenario: No tour is on
- **WHEN** the host looks at the lobby
- **THEN** right above Start game their phone says new players can watch the 5-minute tutorial on the TV first, with a Play tutorial button

#### Scenario: Start game during the tour
- **WHEN** the host taps Start game while the tour is playing or paused
- **THEN** their phone asks "Stop the tutorial and start the game?" and says the tutorial can't be played again once the game starts
- **AND** when they confirm, the tour ends at once and the game starts as usual

#### Scenario: Host keeps watching
- **WHEN** the host taps Keep watching on that question
- **THEN** the game does not start and the tour is unchanged

#### Scenario: Host leaves
- **WHEN** the host leaves the lobby during the tour
- **THEN** the tour stops, the lobby is shown, and the new host can start it again

### Requirement: Language
The host SHALL choose friendly Taglish or English for the tour and the tips, for the board and every phone in the room. Play tutorial SHALL ask for the language first, and the tour SHALL start only after one is picked. Tips SHALL be in English when no language was ever picked.

#### Scenario: Taglish chosen
- **WHEN** the host picks Taglish and starts the tour
- **THEN** the narrator and captions are in Taglish, and words such as Suerte, Presinto and Buy appear as they do on screen

#### Scenario: Asked before the tour
- **WHEN** the host taps Play tutorial
- **THEN** the phone asks for Taglish or English, and the tour starts in the one they tap

#### Scenario: Host changes their mind
- **WHEN** the host taps Cancel instead of a language
- **THEN** the tour does not start and the language is unchanged

#### Scenario: Language changed mid-tour
- **WHEN** the host changes the language during a chapter
- **THEN** the current line restarts in the new language

#### Scenario: Not a language
- **WHEN** a message sets the language to anything other than Taglish or English
- **THEN** it is refused

### Requirement: Friendly Taglish
Taglish SHALL use short everyday sentences, with lines about good news spoken in a happy or excited voice, and SHALL keep the game's own words and button names exactly as they appear on screen.

#### Scenario: A button is named
- **WHEN** a Taglish line tells the player to press a button
- **THEN** it names the button as it is written on the phone, such as Buy or Roll dice

### Requirement: Captions and sound
Every spoken line SHALL also show as a caption on the board. When the browser blocks sound, the board SHALL ask for a tap on the board to turn it on, and captions SHALL keep running. When a line's audio cannot load, the tour SHALL continue with captions only, timed by the length of the text, and the board SHALL say the voice could not load. The room's sound setting SHALL also mute the narrator.

#### Scenario: Sound blocked
- **WHEN** the tour starts on a board where nobody has tapped yet
- **THEN** the board shows "Tap the board to turn on sound" and the captions start

#### Scenario: Audio fails
- **WHEN** a line's audio file cannot be loaded
- **THEN** its caption shows for a time based on its length, the next line follows, and the board says the voice could not load

#### Scenario: Room sound off
- **WHEN** the room's sound is off
- **THEN** no narration plays and the captions carry the tour

### Requirement: Late joiners and reconnects
The tour's chapter, step, pause state and language SHALL be kept in the room, so a board or phone that joins, refreshes or reconnects SHALL show the current step without restarting the tour.

#### Scenario: Player joins halfway
- **WHEN** a player takes a seat during chapter 5
- **THEN** their phone shows that the tutorial is on chapter 5 and the board carries on

#### Scenario: Board refreshes
- **WHEN** the board is refreshed during the tour
- **THEN** it returns to the current step, after a tap if sound is blocked, and does not start from the beginning

#### Scenario: Phone comes back
- **WHEN** a phone that was locked during the phone chapter comes back
- **THEN** it highlights the tab for the current step

### Requirement: First-time tips during a game
During a game, the first time each of these happens the board SHALL play a voiced tip of 5 to 10 seconds with a caption, in the room's tutorial language: first doubles, first visit to Presinto, first chance to build, first debt, first trade offer. A tip SHALL start only after the token and any other motion for its moment has finished. Each tip SHALL play at most once per game and SHALL NOT pause the game or delay any action. The host SHALL be able to turn tips off; they SHALL be on by default.

#### Scenario: First doubles
- **WHEN** a player rolls doubles for the first time in the game
- **THEN** the board plays the doubles tip saying the player rolls again and that three doubles in a row send them to Presinto

#### Scenario: Second doubles
- **WHEN** doubles are rolled again later in the same game
- **THEN** no tip plays

#### Scenario: Tips off
- **WHEN** the host has turned tips off
- **THEN** no tip plays during the game

#### Scenario: Two tips at once
- **WHEN** a tip is due while another is playing
- **THEN** it waits until the first ends, and is dropped if it would start more than 10 seconds late

#### Scenario: Player who is not the host turns tips off
- **WHEN** a player who is not the host sends a request to turn tips on or off
- **THEN** it is refused and the setting is unchanged

#### Scenario: Sent to Presinto
- **WHEN** a card or Huli Ka! sends a player to Presinto for the first time
- **THEN** the voice and its caption start after the token is in Presinto

### Requirement: Guided tour from the start page
The start page SHALL offer "Watch how to play", ask for Taglish or English, and play the same guided tour on that screen without a room. The screen itself SHALL have buttons to go back, pause, go to the next part and close.

#### Scenario: Watching before anyone joins
- **WHEN** someone chooses "Watch how to play" and a language
- **THEN** the tour plays in that language with its captions, and returns to the start page after its last line

#### Scenario: Closing early
- **WHEN** someone chooses Close or presses Escape during the tour
- **THEN** the voice stops and the start page is shown

#### Scenario: The voice cannot play
- **WHEN** the voice files cannot load
- **THEN** the tour goes on with captions only and says so

### Requirement: The trade offer tip ends with the offer
The trade offer tip SHALL leave the board within one second once no trade offer is open.

#### Scenario: Trade done while the tip plays
- **WHEN** the only open offer is accepted while the tip is showing
- **THEN** its caption and voice stop before the trade animation is over

#### Scenario: Another offer is still open
- **WHEN** one of two offers is declined while the tip is showing
- **THEN** the tip carries on

### Requirement: The tour covers auctions, help and the settings
The tour SHALL explain auctions and how to bid, passing the host, the help button, the phone's own sounds, and the game settings in the lobby. Each line SHALL show the game's own screen with an example of what it says.

#### Scenario: Auctions
- **WHEN** the narrator explains auctions
- **THEN** the board shows an example auction of a place nobody bought, and then the example phone shows the highest bid with a bid button ringed

#### Scenario: Game settings
- **WHEN** the narrator explains the game settings
- **THEN** the example phone shows the lobby with the turn timer, the time limit and auctions, without the buttons of a running game

#### Scenario: Help in the language of the tour
- **WHEN** the tour is in Taglish and the narrator explains the help button
- **THEN** the example phone shows the button in Taglish, with the words the narrator says

#### Scenario: A recording is missing
- **WHEN** the recording of one of these lines cannot load
- **THEN** its caption is shown and the tour goes on

### Requirement: Tour explains trading while waiting
The tour's trading chapter SHALL say, in Taglish and English, that players can trade with anyone while they wait and that such a trade happens when the turn ends.

#### Scenario: Trading chapter
- **WHEN** the trading chapter plays
- **THEN** the voice, the caption and the drawn phones show a waiting player making an offer, and the words say when a trade between two waiting players happens

#### Scenario: Voice can't play
- **WHEN** the recording can't be played
- **THEN** the caption still says it

### Requirement: Tour explains planning while waiting
The tour's step about Properties SHALL say, in Taglish and English, that a player can plan these while they wait and that the plans happen when the turn ends.

#### Scenario: Properties step
- **WHEN** the step plays
- **THEN** the voice and the caption say it in the chosen language

#### Scenario: A recording is missing
- **WHEN** its recording cannot load
- **THEN** the caption still says it and the tour goes on
