# in-game-help Specification Delta

## ADDED Requirements

### Requirement: Help explains trading at any time
The Trade topic SHALL say, in both languages, that a player can trade with anyone at any time, that offers stay open for one round, and that a trade between two waiting players happens when the current turn ends.

#### Scenario: Reading the topic
- **WHEN** a player opens Trade in help
- **THEN** it says those three things, and nothing says offers are only for the player on turn

#### Scenario: Example matches the rules
- **WHEN** the topic's example is checked against the engine
- **THEN** every trade it shows is one the engine allows
