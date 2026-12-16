# tv-use Specification Delta

## ADDED Requirements

### Requirement: Using the board with a remote
On every board screen the arrow buttons SHALL move between the buttons that can be used, OK SHALL press the chosen one, and Back or Escape SHALL close what is open. The chosen button SHALL have a ring that is easy to see from across a room. A pointer or mouse SHALL keep working.

#### Scenario: First press
- **WHEN** someone presses an arrow on the start page
- **THEN** the ring appears on the main button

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

#### Scenario: The chosen button goes away
- **WHEN** the screen changes while the ring is on a button that disappears
- **THEN** the next arrow press starts again from the main button

### Requirement: Keeping the TV awake
While a game is played, or players wait in the lobby, the board SHALL try to keep the screen on. It SHALL stop after 20 minutes in which nobody did anything. Where it cannot, the game SHALL go on and the board SHALL say what to do about the screen saver on that TV.

#### Scenario: The browser can do it
- **WHEN** a game is played in a browser that can keep the screen on
- **THEN** the screen stays on during play

#### Scenario: The browser refuses or never answers
- **WHEN** the request fails or gets no answer
- **THEN** the game goes on and the reminder is shown

#### Scenario: An LG TV that cannot turn it off
- **WHEN** the board cannot keep an LG TV awake
- **THEN** the QR page says to press a button on the remote when the screen saver appears, instead of asking to turn it off

#### Scenario: Everyone left
- **WHEN** nobody does anything for 20 minutes
- **THEN** the TV may rest again

#### Scenario: A playlist is playing
- **WHEN** the host's YouTube playlist plays on the board
- **THEN** the keep-awake video is off and the music is not interrupted

### Requirement: Opening the game again on a TV
The game SHALL also open from a short address. On a television the first of the start page's three cards SHALL say to save the page in the TV browser's menu, so nobody types the address again.

#### Scenario: Short address
- **WHEN** someone types the short address
- **THEN** the start page opens

#### Scenario: On a TV
- **WHEN** the start page opens on a television
- **THEN** the first card says to save the page

#### Scenario: Not a TV
- **WHEN** it opens on a laptop or phone
- **THEN** the first card says to open the game on a TV

#### Scenario: Extra words in the address
- **WHEN** someone adds a path or code to the short address
- **THEN** only the start page opens

### Requirement: Light additions
Remote control and keep-awake SHALL NOT make the board noticeably heavier to draw.

#### Scenario: Nobody touches the remote
- **WHEN** a game runs with no remote presses
- **THEN** the remote support does no work

#### Scenario: A slow TV
- **WHEN** the board already switched to simple motion
- **THEN** keep-awake does not raise the board's processor use by more than 1 point
