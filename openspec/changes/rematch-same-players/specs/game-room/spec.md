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
- **WHEN** a phone that was not invited, the host's phone or the board sends an answer
- **THEN** it is refused and no answer changes

#### Scenario: Only kept vehicles are left
- **WHEN** every vehicle is taken except those kept for undecided players, and a new player scans
- **THEN** the new player can take one, and an invited player who then says yes picks another or is told the room is full

### Requirement: Change a name or vehicle in the rematch lobby
Until the game starts, every player in a rematch lobby, the host included, SHALL be able to change their own nickname and vehicle from their phone. A player is recognised by their seat, never by their name or vehicle.

#### Scenario: A new name and vehicle
- **WHEN** Ben, who is in, picks the name Benjie and a free vehicle and saves
- **THEN** every screen shows Benjie with that vehicle, and Ben's old vehicle is free for others

#### Scenario: Taken by someone else
- **WHEN** Ben picks a name or vehicle that another player has, or that is kept for an undecided player
- **THEN** it is refused with the reason and nothing changes

#### Scenario: After the start
- **WHEN** a phone asks to change its name or vehicle after the game started
- **THEN** it is refused

### Requirement: Settings carry over to a rematch
The new lobby SHALL start with the finished game's turn timer, time limit, sound and music settings, and its host SHALL be able to change them before the start.

#### Scenario: Same settings
- **WHEN** a rematch follows a game with no turn timer and a playlist
- **THEN** the new lobby has no turn timer and the same playlist

#### Scenario: Wrong settings
- **WHEN** a room is created with a setting that is not allowed
- **THEN** it is refused and no room is created
