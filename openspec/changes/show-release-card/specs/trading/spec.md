## ADDED Requirements

### Requirement: Asking for a release card
The trade form SHALL list each release card the player holds under "You give" and each one the other player holds under "You get", with its logo, name and what it does. The incoming offer, the sent offer and the confirmation SHALL name the release card on the side it is on.

#### Scenario: Asking for the other player's card
- **WHEN** Ana holds a release card and Ben makes an offer to Ana
- **THEN** "You get" on Ben's phone lists the release card and says Ana has one, and an offer asking for it can be sent

#### Scenario: Nobody has one
- **WHEN** neither player holds a release card
- **THEN** the form shows no release card row

#### Scenario: The card is gone before sending
- **WHEN** Ana uses the release card while Ben has it ticked in the form
- **THEN** the row disappears and what Ben sends does not include it

#### Scenario: The card is gone while the offer is open
- **WHEN** Ana uses a release card that an open offer asks for
- **THEN** the offer closes, and both phones say Ana no longer has the release card

#### Scenario: Asking for a card the other player does not hold
- **WHEN** an offer arrives that asks for a release card the other player does not hold
- **THEN** the offer is refused and nothing changes
