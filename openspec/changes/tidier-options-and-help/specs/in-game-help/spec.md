# in-game-help Specification Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
- **THEN** help follows the host's pick, or opens in Taglish if there is none

#### Scenario: Nobody chose a language
- **WHEN** neither the host nor the player picked a language
- **THEN** the button and help are in English
