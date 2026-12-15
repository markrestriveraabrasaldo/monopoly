## ADDED Requirements

### Requirement: Joining a rematch without scanning
A phone that accepts an invitation SHALL join the new room in the same tab with the nickname and vehicle it had, and SHALL get a new seat secret. Each invitation SHALL work only for the player it was sent to and only until the new game starts.

#### Scenario: One tap
- **WHEN** Ben taps "Yes, I'm in!"
- **THEN** Ben is seated in the new lobby with the same name and vehicle, no new tab opens, and the TV shows Ben as joined

#### Scenario: The vehicle or name is taken
- **WHEN** a new player tries to take the name or vehicle of an invited player who has not said no
- **THEN** it is refused as taken, and they pick another

#### Scenario: Too late
- **WHEN** a phone accepts after the new game started or the room filled up
- **THEN** it says so and the new game is unchanged

#### Scenario: Nothing private is passed on
- **WHEN** an invitation is sent
- **THEN** it holds no cash, no seat secret and no board key

#### Scenario: Yes after no
- **WHEN** Carla said no, and then taps "Join after all" before the start
- **THEN** Carla is seated, with another vehicle or name to pick if theirs was taken meanwhile

#### Scenario: Answering for someone else
- **WHEN** a phone uses an invitation that is not its own player's, or one that does not exist
- **THEN** it is refused and no answer changes

### Requirement: Settings carry over to a rematch
The new lobby SHALL start with the finished game's turn timer, time limit, sound and music settings, and its host SHALL be able to change them before the start.

#### Scenario: Same settings
- **WHEN** a rematch follows a game with no turn timer and a playlist
- **THEN** the new lobby has no turn timer and the same playlist

#### Scenario: Wrong settings
- **WHEN** a room is created with a setting that is not allowed
- **THEN** it is refused and no room is created
