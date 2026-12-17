# player-session Specification

## Purpose

Keeps each player tied to their own seat for the whole game: reconnecting after a drop, moving a seat to a new device, passing the host role, and dealing with players who are disconnected, idle or leaving.

## Requirements

### Requirement: Seat ownership
The system SHALL give each seated player a seat secret that is known only to that player's device, and SHALL accept game actions for a seat only from a connection that proved it holds that seat's secret.

#### Scenario: Action from the seat's own device
- **WHEN** a player's device sends an action over a connection opened with its seat secret
- **THEN** the action is treated as coming from that player

#### Scenario: Action for someone else's seat
- **WHEN** a device sends an action that names another player's seat
- **THEN** the action is refused and the other player's cash, properties and state are unchanged

#### Scenario: Invalid seat secret
- **WHEN** a device tries to connect with a seat secret that does not match any seat in the room
- **THEN** the connection is refused and it receives no game data

### Requirement: Reconnecting to your own seat
The system SHALL let a seated player whose connection dropped, or who reopened the page, resume their own seat with their cash, properties, cards and position unchanged, at any time before the room is deleted or the player is removed.

#### Scenario: Player reconnects mid-game
- **WHEN** a player's phone loses its connection and reconnects with its seat secret
- **THEN** the phone shows the current game with that player's own cash and properties exactly as they were

#### Scenario: Disconnected player keeps everything
- **WHEN** a player has been disconnected for any length of time and the host has not removed them
- **THEN** their cash, properties, buildings and cards are unchanged and still theirs

#### Scenario: Removed player cannot reconnect
- **WHEN** a player who was removed or kicked tries to reconnect with their old seat secret
- **THEN** the connection is refused

### Requirement: Seat transfer to a new device
The system SHALL let the host issue a one-time seat transfer code for a named seat, shown as a QR on the host's phone only. Using the code on a new device SHALL move the seat to that device and invalidate the seat's previous secret. The code SHALL expire after 2 minutes or after one use.

#### Scenario: Player moves to a new phone
- **WHEN** the host issues a transfer code for Ana's seat and Ana scans it on a new phone within 2 minutes
- **THEN** the new phone holds Ana's seat with her state intact and her old phone can no longer act for the seat

#### Scenario: Transfer code reused or expired
- **WHEN** a transfer code is used a second time, or after 2 minutes
- **THEN** it is refused and the seat stays with its current device

#### Scenario: Non-host cannot issue a transfer
- **WHEN** a player who is not the host requests a transfer code for any seat
- **THEN** the request is refused

#### Scenario: Transfer code is never shown on the board
- **WHEN** the host issues a transfer code
- **THEN** the code appears only on the host's phone and is not sent to the board or to any other phone

### Requirement: Rejoin from the board's QR with host approval
The system SHALL let a device that opens the join link after the start ask to rejoin a seat whose player is disconnected, by picking that nickname. The host's phone SHALL show the request with Allow and Deny. Allowing SHALL move the seat to the device and invalidate its previous secret. The device SHALL get no game data before approval, and a request SHALL expire after 2 minutes.

#### Scenario: Player rejoins on a new phone
- **WHEN** Ana's phone is disconnected, a new phone opens the join link, picks "Ana", and the host taps Allow
- **THEN** the new phone holds Ana's seat with her state intact and her old seat secret no longer works

#### Scenario: Host denies a rejoin request
- **WHEN** a device asks to rejoin as Ana and the host taps Deny
- **THEN** the device is told the request was declined, receives no game data, and Ana's seat is unchanged

#### Scenario: Connected seat cannot be requested
- **WHEN** a device asks to rejoin as a player who is currently connected
- **THEN** the request is refused and never reaches the host

#### Scenario: Rejoin request expires
- **WHEN** the host has not answered a rejoin request within 2 minutes
- **THEN** the request lapses and the device can ask again

#### Scenario: Only the host can answer
- **WHEN** a player who is not the host tries to allow a rejoin request
- **THEN** the answer is refused and the request stays open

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

### Requirement: Disconnected player's turn
The system SHALL wait when it is the turn of a disconnected player, and SHALL offer the host the choices to keep waiting, skip the turn, or remove the player. Skipping SHALL finish that turn in the same safe way as an expired turn timer.

#### Scenario: Game waits for a disconnected player
- **WHEN** it becomes the turn of a player who is disconnected
- **THEN** the turn timer does not run, the board shows that the game is waiting for that player, and the host is offered skip and remove

#### Scenario: Host skips the turn
- **WHEN** the host skips a disconnected player's turn
- **THEN** the turn is finished safely without buying anything and play passes to the next player, and the skipped player keeps all their assets

#### Scenario: Player returns while the game is waiting
- **WHEN** the disconnected player reconnects before the host decides
- **THEN** the turn continues normally and the turn timer starts

#### Scenario: Non-host cannot skip
- **WHEN** a player who is not the host sends a skip for another player's turn
- **THEN** the request is refused

### Requirement: Removing a disconnected player
The system SHALL let the host, and only the host, remove a player who is currently disconnected. Removal SHALL be permanent: the player's buildings are removed, their properties return to the bank unowned and unmortgaged, their cash is discarded, and they cannot rejoin.

#### Scenario: Host removes a disconnected player
- **WHEN** the host removes a disconnected player and confirms
- **THEN** that player is out of the game, their properties become unowned, and the board announces the removal

#### Scenario: Host cannot remove a connected player this way
- **WHEN** the host tries to remove a player who is connected and has not met the idle kick rule
- **THEN** the request is refused and the player stays in the game

#### Scenario: Non-host cannot remove
- **WHEN** a player who is not the host sends a remove request
- **THEN** the request is refused

### Requirement: Kicking a repeatedly idle player
The system SHALL count, per player, how many of their turns were finished automatically by the turn timer over the whole game. The count SHALL never decrease or reset, including when the player takes a turn themselves, disconnects, reconnects or moves to a new device. The host SHALL be able to kick a connected player only when that count is 3 or more. A kick SHALL have the same effect as removal.

#### Scenario: Kick becomes available after three auto-played turns
- **WHEN** a connected player has had 3 turns finished by the turn timer at any points in the game
- **THEN** the host is offered the option to kick that player

#### Scenario: Kick refused below three
- **WHEN** the host tries to kick a connected player whose count of auto-played turns is 2
- **THEN** the kick is refused

#### Scenario: Count does not reset when the player plays
- **WHEN** a player with 2 auto-played turns completes several turns themselves and later has another turn finished by the timer
- **THEN** their count is 3 and the host is offered the option to kick them

#### Scenario: Count survives reconnecting
- **WHEN** a player with 2 auto-played turns disconnects and reconnects, or moves their seat to a new device
- **THEN** their count is still 2

#### Scenario: Non-host cannot kick
- **WHEN** a player who is not the host sends a kick for a player whose count is 3 or more
- **THEN** the kick is refused

### Requirement: Leaving the game
The system SHALL let any player leave a game in progress after a confirmation step. Leaving SHALL count as bankruptcy to the bank and SHALL be permanent. If the leaving player is the host, the host role SHALL pass to the next connected player first.

#### Scenario: Player leaves
- **WHEN** a player chooses "Leave game" and confirms
- **THEN** they are out of the game, their buildings are removed, their properties become unowned, and play continues without them

#### Scenario: Leave without confirming
- **WHEN** a player taps "Leave game" but does not confirm
- **THEN** nothing changes

#### Scenario: A player cannot make another player leave
- **WHEN** a device sends a leave request that names another player's seat
- **THEN** the request is refused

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
