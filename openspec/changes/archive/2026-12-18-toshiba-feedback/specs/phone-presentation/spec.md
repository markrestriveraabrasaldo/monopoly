# phone-presentation Specification Delta

## ADDED Requirements

### Requirement: The clock on Rent to pay
While the player on turn is short of cash and the turn timer runs, Rent to pay SHALL show the time left and say what it is for. In the last 10 seconds the box SHALL turn red and say what the game will do for them, for example "Then the game mortgages Malate for you and pays Ben." When selling everything would not cover the debt, it SHALL say the player will be out of the game.

#### Scenario: Extra time
- **WHEN** Ana is short with 52 seconds left
- **THEN** her phone shows 0:52 and "Extra time to raise it, because you're short of cash."

#### Scenario: Last seconds
- **WHEN** 9 seconds are left
- **THEN** the box is red and says what the game will sell or mortgage and whom it pays

#### Scenario: Not her turn
- **WHEN** Ben owes money from a card on Ana's turn
- **THEN** his phone shows no clock, and Raise it for me is still offered when it covers the debt

#### Scenario: Timer off
- **WHEN** the turn timer is off
- **THEN** no clock is shown

### Requirement: Pass the host from the lobby
The host's lobby page SHALL have the same Host card as Options during a game, saying that the host changes the game settings and starts the game. The host SHALL pick a connected player and confirm before the host buttons move.

#### Scenario: Host passes it before the start
- **WHEN** Ana, the host, picks Ben in the lobby and confirms
- **THEN** Ben becomes the host and gets the settings and Start game

#### Scenario: Not for others, not alone
- **WHEN** a player who is not the host opens the lobby, or the host is alone
- **THEN** no Host card shows

#### Scenario: Changing their mind
- **WHEN** the host picks Ben and then presses Cancel
- **THEN** nothing changes
