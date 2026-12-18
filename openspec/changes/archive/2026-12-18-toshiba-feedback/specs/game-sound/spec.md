# game-sound Specification Delta

## ADDED Requirements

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
