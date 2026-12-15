## ADDED Requirements

### Requirement: Joining a rematch without scanning
A phone that accepts an invitation SHALL join the new room in the same tab with the nickname and vehicle it had, and SHALL get a new seat secret. An invitation SHALL carry only the new room's join code.

#### Scenario: One tap
- **WHEN** Ben taps "Join the rematch"
- **THEN** Ben is seated in the new lobby with the same name and vehicle, no new tab opens, and the TV shows Ben as joined

#### Scenario: The vehicle or name is taken
- **WHEN** a new player already took Ben's vehicle or name
- **THEN** Ben's phone says which one is taken and asks for another, with the rest filled in

#### Scenario: Too late
- **WHEN** a phone accepts after the new game started or the room filled up
- **THEN** it says so and the new game is unchanged

#### Scenario: Nothing private is passed on
- **WHEN** an invitation is sent
- **THEN** it holds no cash, no seat secret and no board key

### Requirement: Settings carry over to a rematch
The new lobby SHALL start with the finished game's turn timer, time limit, sound and music settings, and its host SHALL be able to change them before the start.

#### Scenario: Same settings
- **WHEN** a rematch follows a game with no turn timer and a playlist
- **THEN** the new lobby has no turn timer and the same playlist

#### Scenario: Wrong settings
- **WHEN** a room is created with a setting that is not allowed
- **THEN** it is refused and no room is created
