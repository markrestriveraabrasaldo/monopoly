## ADDED Requirements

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
