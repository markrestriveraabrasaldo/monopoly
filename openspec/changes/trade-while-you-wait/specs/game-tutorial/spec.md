# game-tutorial Specification Delta

## ADDED Requirements

### Requirement: Tour explains trading while waiting
The tour's trading chapter SHALL say, in Taglish and English, that players can trade with anyone while they wait and that such a trade happens when the turn ends.

#### Scenario: Trading chapter
- **WHEN** the trading chapter plays
- **THEN** the voice, the caption and the drawn phones show a waiting player making an offer, and the words say when a trade between two waiting players happens

#### Scenario: Voice can't play
- **WHEN** the recording can't be played
- **THEN** the caption still says it
