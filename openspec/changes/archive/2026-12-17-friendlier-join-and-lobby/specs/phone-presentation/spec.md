# phone-presentation Specification Delta

## ADDED Requirements

### Requirement: Join page with drawn vehicles
The join page SHALL show each vehicle's drawing and name, mark the ones already taken, and say in one line what happens after joining.

#### Scenario: Choosing
- **WHEN** a player opens the join link
- **THEN** they see eight drawn vehicles and that the host starts the game when everyone is in

#### Scenario: Already taken
- **WHEN** another player holds the Jeepney
- **THEN** it is greyed with that player's name and can't be picked

#### Scenario: Taken at the last moment
- **WHEN** someone else takes the vehicle first
- **THEN** the phone says so, keeps the name filled in and asks for another vehicle

### Requirement: Lobby shows everyone's vehicle
The lobby on phones SHALL list every player with their vehicle. The host SHALL see, in this order: players, game settings, the tutorial box, Start game, music and tutorial settings.

#### Scenario: Someone joins
- **WHEN** Carla joins with the Bangka
- **THEN** her vehicle drives into the list on every phone in the lobby

#### Scenario: Start game within reach
- **WHEN** four players are in on a 390 by 844 phone
- **THEN** Start game comes before music, with the tutorial box right above it

#### Scenario: Guest
- **WHEN** a player who is not the host opens the lobby
- **THEN** they see players and settings and no control they can't use

#### Scenario: Reduce motion or reconnecting
- **WHEN** the phone is set to reduce motion, or reloads
- **THEN** every vehicle is simply there
