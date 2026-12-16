# tv-use Specification Delta

## ADDED Requirements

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

#### Scenario: Everyone left
- **WHEN** nobody does anything for 20 minutes
- **THEN** the TV may rest again, until somebody does something

### Requirement: A web page about the game
A short address SHALL open a web page that says what the game is, how to start, what happens in a game, what is needed, how to win and what is stored. It SHALL have a Play now button that opens the game. Its text SHALL be readable without scripts, with a title, description and sharing picture. Every fact on it SHALL match the game. It SHALL NOT track visitors.

#### Scenario: With a remote
- **WHEN** the page opens on a TV and someone presses OK
- **THEN** the game's start page opens, because Play now is already chosen

#### Scenario: A search engine
- **WHEN** a search engine reads the page
- **THEN** it finds all the text, the description and the sitemap without running scripts

#### Scenario: The game changes
- **WHEN** a number or place in the game changes and the page still shows the old one
- **THEN** a test fails

### Requirement: Opening the game again on a TV
The game SHALL also be reachable from the short address of its web page. On a television the first of the start page's three cards SHALL say to save the page in the TV browser's menu, so nobody types the address again.

#### Scenario: Short address
- **WHEN** someone types the short address and presses Play now
- **THEN** the start page opens

#### Scenario: On a TV
- **WHEN** the start page opens on a television
- **THEN** the first card says to save the page

#### Scenario: Not a TV
- **WHEN** it opens on a laptop or phone
- **THEN** the first card says to open the game on a TV

#### Scenario: Extra words in the address
- **WHEN** someone adds a path or code to the short address
- **THEN** only the web page opens

### Requirement: Light additions
Remote control and keep-awake SHALL NOT make the board noticeably heavier to draw.

#### Scenario: Nobody touches the remote
- **WHEN** a game runs with no remote presses
- **THEN** the remote support does no work

#### Scenario: A slow TV
- **WHEN** the board already switched to simple motion
- **THEN** keep-awake does not raise the board's processor use by more than 1 point
