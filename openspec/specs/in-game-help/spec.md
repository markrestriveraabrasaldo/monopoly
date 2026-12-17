# in-game-help Specification

## Purpose

Lets any player read, or listen to, short explanations of the confusing rules on their own phone at any time, without interrupting the game.

## Requirements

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

### Requirement: Help matches the rules
Every amount shown in a topic SHALL come from the game's own content, and every rule stated SHALL be the rule the game applies.

#### Scenario: Amounts follow the game
- **WHEN** the game's content has a different station rent, or one more station
- **THEN** the Train at utility page shows the new rent, or one more row, without a change to the help text

#### Scenario: Mortgage example
- **WHEN** a player opens Sangla
- **THEN** it says mortgaging Sampaloc gives ₱500 and lifting it costs ₱550, the same as the game gives and charges

#### Scenario: A wrong example is caught
- **WHEN** an example in a topic differs from what the rules engine does
- **THEN** the automated tests fail

### Requirement: Help never interrupts the game
Opening, reading or listening to a topic SHALL affect only that player's phone and SHALL send nothing to the server. It SHALL NOT pause the game or any clock.

#### Scenario: Others carry on
- **WHEN** a player opens a topic during another player's turn
- **THEN** the board and the other phones do not change

#### Scenario: Turn starts while reading
- **WHEN** it becomes the player's turn while a topic is open
- **THEN** the phone says it is their turn and offers a button to Hand, and the turn clock stays visible

#### Scenario: Connection lost
- **WHEN** the phone is disconnected while a topic is open
- **THEN** the topic can still be read, and the phone says it is reconnecting

#### Scenario: No private information
- **WHEN** any player opens any topic
- **THEN** it shows only made-up examples, with no player's cash or private offers

### Requirement: Help language
The system SHALL offer every topic in Taglish and English, with button names and square names as they appear on screen. Help SHALL start in the language the host picked for the tutorial, or in English if nobody picked one. The help button SHALL be in the same language as help. A player SHALL be able to switch, and that choice SHALL be saved on that phone only and SHALL win over the host's.

#### Scenario: Language remembered
- **WHEN** a player picks English, closes help and opens it again
- **THEN** help is in English, and other players' phones are unchanged

#### Scenario: Host picked a language
- **WHEN** the host picked English for the tutorial and a player who never chose opens help
- **THEN** help is in English

#### Scenario: Player switches
- **WHEN** the host picked English and a player switches help to Taglish
- **THEN** that player's help stays in Taglish, and other phones are unchanged

#### Scenario: Saved choice cannot be read
- **WHEN** the phone's saved choice is missing or not a known language
- **THEN** help follows the host's pick, or opens in English if there is none

#### Scenario: Nobody chose a language
- **WHEN** neither the host nor the player picked a language
- **THEN** the button and help are in English

### Requirement: Listening to a topic
The system SHALL play a topic's recordings on the player's own phone when they press Listen, and SHALL stop them when they press Stop, go back, change tab or leave the page. Listen SHALL be shown only when every recording of the topic exists in the chosen language.

#### Scenario: Player listens
- **WHEN** a player presses Listen
- **THEN** only their phone speaks, and the button reads Stop until it ends

#### Scenario: No recording yet
- **WHEN** a topic has no recording in the chosen language
- **THEN** the page shows its text without a Listen button

#### Scenario: Recording fails to load
- **WHEN** a recording cannot be loaded or the phone refuses to play it
- **THEN** the page says the voice could not play, and the text stays

### Requirement: Help where it is needed
Presinto on Hand, Properties, Trade and Rent to pay SHALL each have a link that opens the matching help topic. Going back SHALL return to the same place with nothing lost.

#### Scenario: From Presinto
- **WHEN** a player in Presinto taps the link
- **THEN** the Presinto topic opens, and Back returns to Hand

#### Scenario: A trade being written
- **WHEN** a player opens the Trade topic while writing an offer
- **THEN** the offer is still filled in after Back

#### Scenario: Turn starts while reading
- **WHEN** it becomes the player's turn
- **THEN** the phone says so and offers a button to Hand

#### Scenario: Nothing is sent
- **WHEN** a player opens any topic from a link
- **THEN** no other screen changes

### Requirement: Help explains trading at any time
The Trade topic SHALL say, in both languages, that a player can trade with anyone at any time, that offers stay open for one round, and that a trade between two waiting players happens when the current turn ends.

#### Scenario: Reading the topic
- **WHEN** a player opens Trade in help
- **THEN** it says those three things, and nothing says offers are only for the player on turn

#### Scenario: Example matches the rules
- **WHEN** the topic's example is checked against the engine
- **THEN** every trade it shows is one the engine allows

### Requirement: Help explains planning while waiting
The topics about colours and mortgages SHALL say, in both languages, that building and mortgaging happen at once on the player's turn and can be planned while waiting, for when the turn ends.

#### Scenario: Reading the topics
- **WHEN** a player opens either topic
- **THEN** it says so, and nothing says it can only be done on the player's turn
