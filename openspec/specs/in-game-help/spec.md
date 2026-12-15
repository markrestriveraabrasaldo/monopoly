# in-game-help Specification

## Purpose

Lets any player read, or listen to, short explanations of the confusing rules on their own phone at any time, without interrupting the game.

## Requirements

### Requirement: Help topics in Options
The system SHALL show a "Paano 'to?" button first in Options to every player in a running game. It SHALL open a list of exactly nine topics, in this order: Doubles, Presinto, Kumpletong kulay at bahay, Train at utility, Kulang sa renta, Sangla, Ang bangko, Trade, Pag naubos ang oras. The screens SHALL match the approved pictures of this change.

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
The system SHALL offer every topic in Taglish and English, with button names and square names as they appear on screen. Help SHALL start in the language the host picked for the tutorial, or in Taglish if nobody picked one. A player SHALL be able to switch, and that choice SHALL be saved on that phone only and SHALL win over the host's.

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
- **THEN** help follows the host's pick, or opens in Taglish if there is none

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
