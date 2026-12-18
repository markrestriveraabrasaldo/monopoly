# turn-play Specification Delta

## ADDED Requirements

### Requirement: Extra time when short of cash
When the turn timer is on and the player on turn first owes more than they have, the server SHALL add 60 seconds to their turn, once per turn.

#### Scenario: Short of rent
- **WHEN** Ana lands on Quiapo with 20 seconds left and owes ₱1,120 with ₱300
- **THEN** her turn has 80 seconds left, and her phone and the board show it

#### Scenario: Short twice in one turn
- **WHEN** Ana pays, rolls doubles and is short again in the same turn
- **THEN** no more time is added

#### Scenario: Timer off
- **WHEN** the turn timer is off
- **THEN** no time is added and nothing is finished by time

#### Scenario: A client asks for more
- **WHEN** a phone sends a request for extra time
- **THEN** it is refused and the clock is unchanged

### Requirement: Raise it for me
A player who owes more than they have SHALL be able to ask the game to raise it: the game SHALL sell buildings, the highest first, then mortgage places, the lowest first, until the debt is covered, and pay it. The phone SHALL show exactly what will happen before it is done. It SHALL be offered only when it covers the debt.

#### Scenario: Covered by one mortgage
- **WHEN** Ana owes Ben ₱1,120 with ₱300 and owns Malate and Cubao, and taps Raise it for me, then Do it
- **THEN** Malate is mortgaged for ₱900, Ben gets ₱1,120 and Ana has ₱80

#### Scenario: Not enough to cover it
- **WHEN** selling and mortgaging everything would still leave Ana short
- **THEN** the button is not shown, and a request is refused with "Selling everything would not cover this"

#### Scenario: Someone else asks
- **WHEN** Ben sends Raise it for me for Ana's debt
- **THEN** it is refused and nothing changes

#### Scenario: Pressed twice
- **WHEN** Ana's phone sends the request twice
- **THEN** the second is refused because nothing is owed, and nothing is sold twice

#### Scenario: Back
- **WHEN** Ana opens the preview and taps Back
- **THEN** nothing is sold and the clock keeps running
