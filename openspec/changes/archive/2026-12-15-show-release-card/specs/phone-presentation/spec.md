## ADDED Requirements

### Requirement: Getting a release card
When a player draws a release card or receives one from a bankrupt player, their own phone SHALL show a pop-up with the card's logo that says they got it, that it gets them out of Presinto without paying the release fee, that it works once and that it can be traded. One tap SHALL close it. It SHALL NOT pause the game or any timer. After a trade, the trade result card SHALL show the release card with its logo and what it does instead of a pop-up.

#### Scenario: Drawing it
- **WHEN** Ana draws a release card
- **THEN** Ana's phone shows the pop-up, and no other phone does

#### Scenario: Drawing another card
- **WHEN** Ana draws any other card
- **THEN** no release card pop-up appears

#### Scenario: Reloading
- **WHEN** Ana reloads the phone after drawing the card
- **THEN** the pop-up does not come back, and the card is shown on the Hand screen

#### Scenario: The timer runs out behind it
- **WHEN** the turn timer reaches zero while the pop-up is open
- **THEN** the turn finishes as usual, and Ana keeps the card

### Requirement: Release card on the Hand screen
While a player holds a release card, their Hand screen SHALL show it above the action buttons with its logo, its name and "Gets you out of Presinto free, once. You can also trade it." Holding two SHALL be shown as "2 release cards". The roll button SHALL stay visible without scrolling on a 375 by 667 screen.

#### Scenario: Holding one
- **WHEN** Ana holds a release card and it is anyone's turn
- **THEN** the card is shown near the top of Ana's Hand screen

#### Scenario: In Presinto
- **WHEN** Ana is in Presinto on their turn and holds the card
- **THEN** the card is shown and the "Use release card" button is offered

#### Scenario: Used or traded away
- **WHEN** Ana uses the card or trades it away
- **THEN** it disappears from the Hand screen

#### Scenario: Holding none
- **WHEN** Ana holds no release card
- **THEN** the Hand screen shows no release card and no "Use release card" button
