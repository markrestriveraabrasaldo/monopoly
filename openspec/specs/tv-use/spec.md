# tv-use Specification

## Purpose

Sets out how the shared board works when it is opened in a TV's own browser: using it with a remote, keeping the TV awake, coming back to a game, and staying light enough for a slow TV.

## Requirements

### Requirement: Using the board with a remote
On every board screen the arrow buttons SHALL be able to reach every button that can be used, OK SHALL press the chosen one, and Back or Escape SHALL close what is open. The chosen button SHALL have a ring that is easy to see from across a room. A pointer or mouse SHALL keep working.

#### Scenario: First press
- **WHEN** someone presses an arrow on the start page
- **THEN** the ring appears on the main button

#### Scenario: Opened on a TV
- **WHEN** a board screen opens on a television
- **THEN** its main button is already chosen, so the TV browser has a button to move to from its address bar

#### Scenario: Full screen
- **WHEN** someone presses Full screen or Exit full screen with the remote
- **THEN** the same button, now with its other name, is still chosen and keeps its ring during and after the change, even if the TV takes the keys from the page for a moment

#### Scenario: The TV is busy going into full screen
- **WHEN** full screen starts on a television and its browser holds the remote for a moment
- **THEN** the screen says at once that the remote works again in about 3 seconds, until it does

#### Scenario: The start page while moving
- **WHEN** someone moves between the start page's buttons on a television
- **THEN** the traffic at the bottom keeps driving, because the big picture is not drawn again

#### Scenario: The video takes the remote
- **WHEN** the YouTube video on a television gets the remote's buttons, by a click on it or by itself
- **THEN** the board takes them back and the same button is chosen again

#### Scenario: The host changes the playlist
- **WHEN** the host changes or removes the playlist while the board is used with a remote
- **THEN** the arrows and OK keep working on the board without pointing at it first

#### Scenario: The TV's browser keeps the remote
- **WHEN** a board screen on a television has not been getting the remote's buttons for more than 4 seconds, such as after an address is typed, or for 1 second after full screen ends
- **THEN** it says at the bottom of the screen, away from the address bar, to point at the game and press OK once, until the buttons arrive again

#### Scenario: Choosing the tour's language
- **WHEN** someone presses Watch how to play with the remote
- **THEN** the first language is chosen, and Cancel or Back returns without starting the tour

#### Scenario: Moving
- **WHEN** the ring is on Start a new game and someone presses right
- **THEN** it moves to the nearest button on the right

#### Scenario: Nothing that way
- **WHEN** there is no button in that direction
- **THEN** the ring stays where it is

#### Scenario: Inside a question
- **WHEN** a question is open and someone presses arrows
- **THEN** the ring stays among its buttons, and Back closes it without choosing

#### Scenario: During the tour
- **WHEN** the tour plays from the start page
- **THEN** its Back, Pause, Next part and Close can be reached and pressed

#### Scenario: Every button
- **WHEN** someone uses only the arrows and OK on the start page, tour, QR page, a question, the game, Settings, Screen check, the music player or the winner screen
- **THEN** every button on it can be chosen and pressed

#### Scenario: A notice is shown
- **WHEN** the board shows a notice at the top during a game
- **THEN** Settings and the rest of the board stay on the screen

#### Scenario: A phone
- **WHEN** a player's phone page gets arrow presses
- **THEN** nothing changes

#### Scenario: The chosen button goes away
- **WHEN** the screen changes while the ring is on a button that disappears
- **THEN** the next arrow press chooses the button now standing there, or the main button if there is none

### Requirement: Keeping the TV awake
While a room is open, the board SHALL try to keep the screen on, with the browser's screen lock where there is one. On a television it SHALL also play a small silent video behind the page's panels, partly in plain view but too faint to notice, unless the host's YouTube video is playing. It SHALL stop after 20 minutes in which nobody did anything. Where this fails, the game SHALL go on, and the QR page SHALL still say what to do about the screen saver.

#### Scenario: A laptop
- **WHEN** a room is open in a browser that can keep the screen on
- **THEN** the screen stays on and no extra video plays

#### Scenario: A TV
- **WHEN** a room is open on a television and no YouTube video plays
- **THEN** the silent video plays and starts over when it ends, with the room's music on or off

#### Scenario: The TV stops the silent video with an error
- **WHEN** a television stops the silent video with an error after it has played, such as each time it starts over
- **THEN** the video is loaded and played again at once

#### Scenario: The browser refuses or never answers
- **WHEN** the request for the screen lock fails or gets no answer
- **THEN** a television still plays the silent video, and the game goes on

#### Scenario: The host's YouTube plays
- **WHEN** the host's YouTube video plays
- **THEN** the silent video stops, already while YouTube gets ready, and starts again 20 seconds after YouTube goes quiet

#### Scenario: YouTube is paused
- **WHEN** the host's YouTube video has been paused for 10 seconds on a television
- **THEN** its player is put away so the silent video can play in its box, too faint to notice, over a card that says "Paused" and how to go on; Play goes on with the same song at the same second, and Next and Previous work

#### Scenario: The TV refuses the silent video for a while
- **WHEN** the silent video should be playing but is not moving
- **THEN** it is started again every 10 seconds until it moves

#### Scenario: Everyone left
- **WHEN** nobody does anything for 20 minutes
- **THEN** the TV may rest again, until somebody does something

### Requirement: Opening the game again on a TV
A short address SHALL open the game's start page and nothing else. On a television the first of the start page's three cards SHALL say to save the page in the TV browser's menu, so nobody types the address again.

#### Scenario: Short address
- **WHEN** someone types the short address
- **THEN** the start page opens, with Start a new game chosen on a television

#### Scenario: On a TV
- **WHEN** the start page opens on a television
- **THEN** the first card says to save the page

#### Scenario: Not a TV
- **WHEN** it opens on a laptop or phone
- **THEN** the first card says to open the game on a TV

#### Scenario: Extra words in the address
- **WHEN** someone adds a path or code to the short address
- **THEN** only the start page opens

### Requirement: The start page opens quickly
The start page SHALL show its title, flags and street before the game's code has run. The menu SHALL follow, and the picture of the board after it, without moving what is already there. A screen that was here before SHALL NOT ask again for files that cannot have changed.

#### Scenario: Opened on a slow TV
- **WHEN** the start page is opened and the game's code has not arrived yet
- **THEN** the title, flags and street are already on the screen

#### Scenario: A phone joins
- **WHEN** a phone opens a join link
- **THEN** it never shows the start page

#### Scenario: A new version came out meanwhile
- **WHEN** an open page asks for a part of the game that is no longer there
- **THEN** it loads itself again once, and never over and over

### Requirement: A light winner celebration
The winner celebration SHALL keep its sign, parade, crown, puffs, fireworks, confetti, sun rays and standings, and SHALL be light enough for a TV's browser. Once the parade drives, nothing SHALL be added to or taken off the page for it, its confetti and fireworks SHALL be drawn once and only moved, and the game behind it SHALL hold still.

#### Scenario: Eight vehicles
- **WHEN** a game with eight players ends
- **THEN** the parade, puffs and glowing squares play without the board being worked out again

#### Scenario: Nothing is drawn again
- **WHEN** the celebration plays in full
- **THEN** every movement is handed to the browser at the start, and each ends with the celebration

#### Scenario: Still too slow
- **WHEN** the screen cannot keep up even so
- **THEN** the small extras go first, as in the rest of the game

### Requirement: Light additions
Remote control and keep-awake SHALL NOT make the board noticeably heavier to draw.

#### Scenario: Nobody touches the remote
- **WHEN** a game runs with no remote presses
- **THEN** the remote support does no work

#### Scenario: A slow TV
- **WHEN** the board already switched to simple motion
- **THEN** keep-awake does not raise the board's processor use by more than 1 point
