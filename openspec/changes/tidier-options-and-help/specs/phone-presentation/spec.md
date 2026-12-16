# phone-presentation Specification Delta

## ADDED Requirements

### Requirement: Order of Options
Options SHALL show, from the top: help, pausing (host), the board's sound, music and motion (host), players (host), and last leaving the game and starting over (host). Starting over SHALL open its two choices only when tapped, and each SHALL ask before ending the game.

#### Scenario: Host
- **WHEN** the host opens Options
- **THEN** help and Pause game come first, and Start over is a single row at the bottom

#### Scenario: Guest
- **WHEN** a player who is not the host opens Options
- **THEN** they see help, who can change the board, their own settings and Leave game

#### Scenario: Pressed by mistake
- **WHEN** the host opens Start over and taps a choice
- **THEN** the phone asks first, and Keep playing changes nothing

#### Scenario: Not the host any more
- **WHEN** the host role passes to someone else while Options is open
- **THEN** the host controls disappear and a late tap is refused

### Requirement: Bankruptcy from Rent to pay
When a player owes rent and has nothing left to sell or mortgage, Rent to pay SHALL offer Declare bankruptcy, with the same question as in Options.

#### Scenario: Nothing left
- **WHEN** Carla owes ₱350, has ₱100 and nothing to sell or mortgage
- **THEN** the panel says so and offers a trade or Declare bankruptcy

#### Scenario: Something left
- **WHEN** Carla can still mortgage a place
- **THEN** the panel offers to sell or mortgage, and not bankruptcy

#### Scenario: Changing their mind
- **WHEN** Carla taps it and then Cancel
- **THEN** nothing changes
