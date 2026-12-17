## ADDED Requirements

### Requirement: Tour explains planning while waiting
The tour's step about Properties SHALL say, in Taglish and English, that a player can plan these while they wait and that the plans happen when the turn ends.

#### Scenario: Properties step
- **WHEN** the step plays
- **THEN** the voice and the caption say it in the chosen language

#### Scenario: A recording is missing
- **WHEN** its recording cannot load
- **THEN** the caption still says it and the tour goes on
