# in-game-help Specification Delta

## MODIFIED Requirements

### Requirement: Help topics in Options
The system SHALL show a "Paano 'to?" button first in Options to every player in a running game. It SHALL open a list of exactly ten topics, in this order: Doubles, Presinto, Kumpletong kulay at bahay, Train at utility, Kulang sa renta, Sangla, Ang bangko, Auction, Trade, Pag naubos ang oras. The screens SHALL match the approved pictures of this change.

#### Scenario: Player looks up a rule
- **WHEN** a player presses Paano 'to? and then Presinto
- **THEN** their phone shows the three ways out of Presinto, in plain words

#### Scenario: Going back
- **WHEN** a player presses Back on a topic, and Back again
- **THEN** the phone shows the list, and then Options

#### Scenario: Host and guests
- **WHEN** the host opens Options
- **THEN** the same button is there, above the host controls

#### Scenario: Not in a running game
- **WHEN** the player is in the lobby, is out of the game, or the game has ended
- **THEN** the button is not shown

#### Scenario: Auctions are off
- **WHEN** a player opens the Auction topic in a game with auctions off
- **THEN** the topic says the host turned auctions off, so places nobody buys stay unowned
