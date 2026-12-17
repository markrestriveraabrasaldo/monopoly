# game-animation Specification Delta

## ADDED Requirements

### Requirement: Trades between turns
The board SHALL show trades agreed by waiting players after the current turn ends and before the next turn's sign, each with the trade scene and the words "Between turns". With more than three, the first two SHALL have their own scene and the rest SHALL share one list. The next player SHALL NOT be able to roll before the scenes are over, and their turn clock SHALL start after them. During the turn the board SHALL NOT announce that a trade was agreed.

#### Scenario: One trade agreed
- **WHEN** Ben and Dan agreed a trade during Ana's turn and Ana ends the turn
- **THEN** the board shows the trade scene with what each gave, and then Ben's turn sign

#### Scenario: Five trades agreed
- **WHEN** five trades happen after one turn
- **THEN** two scenes play and one list shows the other three

#### Scenario: Nine trades agreed
- **WHEN** nine trades happen after one turn
- **THEN** two scenes play, the list shows five more, and its last line says there are 2 more in the history

#### Scenario: Trade that could not go through
- **WHEN** an agreed trade fails as the turn ends
- **THEN** the board shows no scene for it and nothing about why

#### Scenario: Motion off
- **WHEN** motion is off
- **THEN** the sign with what each gave shows without movement, for as long as a scene

#### Scenario: No board connected
- **WHEN** no board is connected as the turn ends
- **THEN** the trade happens, every phone says who traded what, and the game goes on

### Requirement: The trade scene leaves the board readable
While a trade shows, the vehicles on the board SHALL stay fully visible in front of the dark middle, and each place SHALL show one owner badge at a time.

#### Scenario: Vehicle beside the middle
- **WHEN** a trade shows and Ben's vehicle stands on Sampaloc
- **THEN** the whole vehicle is visible, not only the half on the square

#### Scenario: Owner changes
- **WHEN** Malate goes from Dan to Ben
- **THEN** Dan's badge turns into Ben's in the same spot, and Malate never shows two badges

#### Scenario: Bankruptcy
- **WHEN** a bankrupt player's places go to another player
- **THEN** each badge turns in its own spot in the same way
