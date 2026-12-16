# game-end Specification Delta

## ADDED Requirements

### Requirement: True reason for going out
When a player goes bankrupt, the board and that player's phone SHALL say they could not pay even after selling everything only if nothing was left to sell or mortgage. Otherwise they SHALL say the player chose to go bankrupt.

#### Scenario: Nothing left
- **WHEN** Carla owes Ben ₱350 and goes bankrupt with no building and every place mortgaged
- **THEN** the board and Carla's phone say Carla couldn't pay ₱350 rent to Ben, even after selling everything

#### Scenario: Chose to stop early
- **WHEN** Carla owes Ben ₱350, still has 3 places to mortgage and declares bankruptcy
- **THEN** the board says Carla couldn't pay ₱350 rent to Ben and chose to go bankrupt, and nothing says Carla sold everything

#### Scenario: Game saved before this change
- **WHEN** a player went out before the update
- **THEN** the screens say the player couldn't pay, without saying what was sold

#### Scenario: No cash revealed
- **WHEN** any reason is shown
- **THEN** it contains no player's cash
