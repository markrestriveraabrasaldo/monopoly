## MODIFIED Requirements

### Requirement: Automatic reconnection
The system SHALL have phones and the board reconnect on their own after a dropped connection and refresh their view from the server's saved state. A page that was away for up to 90 seconds SHALL also get the public events it missed, once. An action without an answer for about 3 seconds SHALL make the phone check its connection, connect again if it is dead, and send the same action again; the server SHALL count it once.

#### Scenario: Wi-Fi drops for everyone
- **WHEN** every device loses its connection for a short time and then regains it
- **THEN** each device reconnects without the player doing anything and shows the current game

#### Scenario: Stale view after reconnecting
- **WHEN** a phone reconnects after missing several actions and sends an action based on its old view
- **THEN** the server checks the action against the current state and refuses it if it is no longer valid

#### Scenario: A roll without an answer
- **WHEN** a player rolls and their phone's connection has died without a word
- **THEN** within a few seconds the phone connects again by itself, shows the roll and where it led, and the roll counts once

#### Scenario: Slow answer
- **WHEN** the server's answer is late but the connection still works
- **THEN** the phone keeps its connection, and the action counts once

#### Scenario: A number the room does not know
- **WHEN** a page says it last got a state that the room no longer keeps or never sent
- **THEN** it gets the current state and no events
