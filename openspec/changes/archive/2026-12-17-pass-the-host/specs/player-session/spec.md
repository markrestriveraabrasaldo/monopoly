# player-session Specification Delta

## ADDED Requirements

### Requirement: Passing the host in Options
During a game the host's Options SHALL have a "Pass the host" row that names the host, says what the host can do, and lists the players who can take over. The phone SHALL ask before passing the role. Afterwards the new host's phone SHALL say that they are the host and where the host buttons are, and the board and the other phones SHALL say who the host is now.

#### Scenario: Passing it on
- **WHEN** Ana, the host, picks Ben and confirms
- **THEN** Ben's phone says he is the host now and that the host buttons are in Options, the TV and the other phones say Ben is the host, and Ana's host buttons are gone

#### Scenario: Changing their mind
- **WHEN** Ana picks Ben and then Cancel
- **THEN** Ana is still the host and no other screen changes

#### Scenario: While paused
- **WHEN** the game is paused and Ana passes the host to Ben
- **THEN** Ben is the host and can resume the game

#### Scenario: Nobody to pass it to
- **WHEN** no other player is connected
- **THEN** the row says there is nobody to pass it to and nothing can be tapped

#### Scenario: Guest looks at Options
- **WHEN** a player who is not the host opens Options
- **THEN** they see who the host is and no way to pass the role

## MODIFIED Requirements

### Requirement: Host role and handover
The system SHALL have exactly one host at all times while a room has players. The host SHALL be able to hand the role to another player who is connected. If the host has been disconnected for 2 minutes, the role SHALL pass automatically to the next connected player in turn order.

#### Scenario: Host hands over the role
- **WHEN** the host hands the role to another player
- **THEN** that player gains the host controls and the previous host loses them

#### Scenario: Chosen player is offline
- **WHEN** the host hands the role to a player whose phone is disconnected
- **THEN** it is refused, the host stays the same, and the host's phone says that player is offline

#### Scenario: Too late
- **WHEN** the role already passed to someone else and the previous host's confirmation arrives
- **THEN** it is refused and the host stays the same

#### Scenario: Host offline for two minutes
- **WHEN** the host has been disconnected for 2 minutes and at least one other player is connected
- **THEN** the next connected player in turn order becomes host and the board shows the new host

#### Scenario: Returning host is a normal player
- **WHEN** the original host reconnects after the role has passed
- **THEN** they resume their seat as a normal player and have no host controls unless the role is handed back

#### Scenario: Non-host cannot take the role
- **WHEN** a player who is not the host sends a request to make themselves or anyone else host
- **THEN** the request is refused
