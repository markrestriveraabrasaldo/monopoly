## ADDED Requirements

### Requirement: Continuing the last game from the start page
The start page SHALL offer "Continue last game" with the players' nicknames when this browser showed the board of a game that has at least one player, has not ended and was last seen less than 24 hours ago. Choosing it SHALL reopen the same board. The record SHALL stay in that browser.

#### Scenario: The TV's browser was closed
- **WHEN** the start page opens in the browser that showed an unfinished game
- **THEN** it offers "Continue last game" with the players' names, and choosing it shows the same room with the same QR code

#### Scenario: Nothing to continue
- **WHEN** the last game ended, was closed for a new one, had no players or was last seen over 24 hours ago, or the stored record is damaged
- **THEN** the button is not shown and a new game can be started

#### Scenario: Another device
- **WHEN** someone opens the start page on a device that never showed that board
- **THEN** it offers no game and shows no nicknames
