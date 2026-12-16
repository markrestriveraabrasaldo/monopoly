# game-tutorial Specification Delta

## MODIFIED Requirements

### Requirement: First-time tips during a game
During a game, the first time each of these happens the board SHALL play a voiced tip of 5 to 10 seconds with a caption, in the room's tutorial language: first doubles, first visit to Presinto, first chance to build, first debt, first trade offer. A tip SHALL start only after the token and any other motion for its moment has finished. Each tip SHALL play at most once per game and SHALL NOT pause the game or delay any action. The host SHALL be able to turn tips off; they SHALL be on by default.

#### Scenario: First doubles
- **WHEN** a player rolls doubles for the first time in the game
- **THEN** the board plays the doubles tip saying the player rolls again and that three doubles in a row send them to Presinto

#### Scenario: Second doubles
- **WHEN** doubles are rolled again later in the same game
- **THEN** no tip plays

#### Scenario: Tips off
- **WHEN** the host has turned tips off
- **THEN** no tip plays during the game

#### Scenario: Two tips at once
- **WHEN** a tip is due while another is playing
- **THEN** it waits until the first ends, and is dropped if it would start more than 10 seconds late

#### Scenario: Player who is not the host turns tips off
- **WHEN** a player who is not the host sends a request to turn tips on or off
- **THEN** it is refused and the setting is unchanged

#### Scenario: Sent to Presinto
- **WHEN** a card or Huli Ka! sends a player to Presinto for the first time
- **THEN** the voice and its caption start after the token is in Presinto
