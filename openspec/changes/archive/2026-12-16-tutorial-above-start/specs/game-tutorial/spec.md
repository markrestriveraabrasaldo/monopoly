## MODIFIED Requirements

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
