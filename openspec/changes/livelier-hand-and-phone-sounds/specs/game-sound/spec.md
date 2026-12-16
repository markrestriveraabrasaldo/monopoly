# game-sound Specification Delta

## ADDED Requirements

### Requirement: Sounds on phones
A phone SHALL play a sound of at most one second when its player's turn starts, when they get a trade offer and when they receive rent. Each phone SHALL have its own switch in Options, on at first and remembered on that phone. The same message SHALL always be visible too.

#### Scenario: Your turn
- **WHEN** Ben's turn starts
- **THEN** Ben's phone plays the turn sound once and no other phone does

#### Scenario: Switched off
- **WHEN** Ben turned sounds off on his phone
- **THEN** his phone plays nothing, still shows every sign, and other phones are unchanged

#### Scenario: Blocked or on silent
- **WHEN** the browser blocks sound or the phone is on silent
- **THEN** the game carries on and no error shows

#### Scenario: Reconnecting
- **WHEN** a phone reconnects with an old offer waiting
- **THEN** it plays no sound

#### Scenario: Several at once
- **WHEN** rent and an offer arrive within one second
- **THEN** one sound plays

## MODIFIED Requirements

### Requirement: Sound effects on the board
The board screen SHALL play a short, cheerful sound for dice, token movement, payments, purchases, buildings, cards, Huli Ka!, a turn change, a player joining, the start of the game and the winner. Phones SHALL play only the sounds listed under "Sounds on phones". Sounds SHALL be made for this game or carry a licence that allows their use.

#### Scenario: Roll with sound on
- **WHEN** sound is on and a player rolls
- **THEN** the board plays the dice sound

#### Scenario: Joining and starting
- **WHEN** sound is on and a player joins the lobby, or the host starts the game
- **THEN** the board plays the join sound, or the start fanfare

#### Scenario: Phones stay silent
- **WHEN** dice roll, a token moves or a house is built
- **THEN** no phone plays a sound for it

#### Scenario: Skipped animations
- **WHEN** the board skips queued animations to catch up
- **THEN** the sounds for the skipped events are not played
