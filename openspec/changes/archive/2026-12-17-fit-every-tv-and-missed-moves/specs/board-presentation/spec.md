## MODIFIED Requirements

### Requirement: The song's box has its own room
While the host's playlist plays, the song's box, the history, the rejoin code and the player cards SHALL NOT cover each other or be cut off, on any TV or laptop page from 960 by 540 up. On a page wide enough, with one or two players the song's box SHALL take the full width, with the history and the rejoin code below it. Otherwise the history SHALL get the whole space beside the song's box and Settings, with the rejoin code under it, so that at least one whole entry can be read. The song's buttons SHALL stay in one row, and the rejoin code SHALL stay large enough to scan.

#### Scenario: Two players on a TV that counts 1280 by 720
- **WHEN** two people play with a playlist on such a TV
- **THEN** the video is wide, its name and buttons are beside it, and the history and rejoin code fill the row below

#### Scenario: Eight players
- **WHEN** eight people play with a playlist
- **THEN** every card, the song's box, the history and the rejoin code fit without covering each other

#### Scenario: Three players on a TV that counts 1280 by 720
- **WHEN** three people play with a playlist on such a TV
- **THEN** the history beside the song shows at least two entries, and the player cards are as tall as before

#### Scenario: A small Android TV
- **WHEN** the TV gives the page 960 by 540 and eight people play with a playlist
- **THEN** the cards, the song's picture and buttons, at least one whole entry, the rejoin code and Settings are all on the screen

#### Scenario: No music
- **WHEN** the music is off
- **THEN** the side looks as before

## ADDED Requirements

### Requirement: The QR page and the first rolls fit small screens
On any wide page from 960 by 540 up, the QR page SHALL show the whole join code and its words, with or without a song and also for a rematch. The "Who goes first" sign SHALL NOT cover the lines above and below it.

#### Scenario: Joining on a small Android TV
- **WHEN** the TV gives the page 960 by 540
- **THEN** the whole code shows with "Point your phone's camera at the code" under it, and the buttons sit beside the title

#### Scenario: The first rolls with eight players
- **WHEN** eight people roll for the first turn on such a TV
- **THEN** the title above the sign and the line at the bottom can both be read

#### Scenario: Larger TVs
- **WHEN** the page is 1280 by 720 or larger
- **THEN** the QR page looks as before
