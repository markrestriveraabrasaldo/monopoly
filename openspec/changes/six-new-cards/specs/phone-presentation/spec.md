## ADDED Requirements

### Requirement: All words of a drawn card on small phones
The drawn card on Hand SHALL grow with its words, so that none are cut on a phone as small as 320x568.

#### Scenario: Very small phone
- **WHEN** a player draws the birthday card on a 320x568 phone
- **THEN** every word of the card and of what happened shows

#### Scenario: Short card
- **WHEN** the card has few words
- **THEN** it keeps the size it had before

### Requirement: Rent after a card is said once on Hand
When a card led to rent, Hand SHALL say so on the card and SHALL NOT also show the "You paid rent" pop-up there.

#### Scenario: On Hand
- **WHEN** Ana's card sends her to Ben's station while she looks at Hand
- **THEN** the card says what she paid, and no rent pop-up covers End turn

#### Scenario: On another tab
- **WHEN** the same happens while she looks at Properties
- **THEN** the pop-up shows there

#### Scenario: Rent without a card
- **WHEN** Ana lands on Ben's place by rolling
- **THEN** the "You paid rent" pop-up shows on Hand as before
