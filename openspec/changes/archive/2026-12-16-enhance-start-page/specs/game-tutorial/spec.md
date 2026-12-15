## ADDED Requirements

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
