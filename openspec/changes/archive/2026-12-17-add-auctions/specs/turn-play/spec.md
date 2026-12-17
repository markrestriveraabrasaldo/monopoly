# turn-play Specification Delta

## MODIFIED Requirements

### Requirement: Buying unowned property
The system SHALL offer the current player the choice to buy an unowned property they land on at its listed price, after a confirmation step. If they decline, the property SHALL be auctioned when auctions are on, and SHALL stay unowned when they are off. The phone SHALL say which of the two happens before they choose.

#### Scenario: Player buys
- **WHEN** the current player lands on an unowned property, chooses "Buy" and confirms, and has enough cash
- **THEN** the price is deducted from their cash, the property becomes theirs, and the board shows the new owner

#### Scenario: Player declines
- **WHEN** the current player declines to buy while auctions are off
- **THEN** the property stays unowned and no cash changes hands

#### Scenario: Not enough cash
- **WHEN** the current player tries to buy a property that costs more than their cash
- **THEN** the purchase is refused and the property stays unowned

#### Scenario: Buying a property you are not on
- **WHEN** a player sends a buy action for a property other than the unowned one their token is on in the current turn
- **THEN** the purchase is refused

### Requirement: Turn timer
The system SHALL run a visible countdown for the current player's turn when the turn timer is on, restarting it each time the player earns another roll. When it reaches zero the system SHALL finish the turn automatically and safely: roll if a roll is owed, decline any purchase, pay what is owed, cancel that player's open trade offer, and end the turn. The timer SHALL NOT run in a pause, an auction, or while the current player is disconnected.

#### Scenario: Timer expires before rolling
- **WHEN** the turn timer reaches zero and the current player has not rolled
- **THEN** the server rolls for them, resolves the square without buying anything, ends the turn, and adds one to that player's count of auto-played turns

#### Scenario: Timer expires on a purchase decision
- **WHEN** the turn timer reaches zero while the current player is deciding whether to buy
- **THEN** the purchase is declined, the place is auctioned if auctions are on, and then the turn ends

#### Scenario: Timer switched off
- **WHEN** the host set the turn timer to off in the lobby
- **THEN** no countdown is shown and turns are never finished automatically by time

#### Scenario: A client cannot extend the timer
- **WHEN** a client sends a request to reset or extend the turn timer
- **THEN** the request is refused and the countdown is unchanged
