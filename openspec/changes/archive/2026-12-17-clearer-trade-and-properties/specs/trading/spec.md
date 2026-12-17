# trading Specification Delta

## ADDED Requirements

### Requirement: Putting an offer together
The trade form SHALL show both sides' places as cards with their colour, price and any mortgage, and SHALL show a place that can't be traded greyed with the reason. Cash SHALL offer quick amounts and say how much cash the player has, only on that player's phone.

#### Scenario: Choosing places
- **WHEN** Ben opens an offer to Dan
- **THEN** Ben sees his own and Dan's places as cards and taps the ones to swap

#### Scenario: Colour with houses
- **WHEN** one of Dan's places is in a colour with a house
- **THEN** its card is greyed and says houses in that colour must be sold first

#### Scenario: Too much cash
- **WHEN** Ben enters more cash than he has
- **THEN** Send offer can't be used and the form says how much Ben has

#### Scenario: The other player's cash
- **WHEN** Ben asks Dan for cash
- **THEN** nothing on Ben's phone says or hints how much Dan has

#### Scenario: A place changes hands meanwhile
- **WHEN** a place in Ben's draft stops being tradable
- **THEN** it leaves the draft and the form says why

### Requirement: Summary before an offer is sent or accepted
Before an offer is sent or accepted, the phone SHALL say what the player gives and gets, any 10 percent fee for mortgaged places, and any colour the trade would complete for either player. It SHALL NOT say whether the trade is good.

#### Scenario: Completes a colour
- **WHEN** Ben owns Pasay and Cubao and asks for Malate
- **THEN** the summary says this completes Mango for Ben

#### Scenario: Helps the other player
- **WHEN** the offer gives Dan the last Leaf place
- **THEN** the summary says this completes Leaf for Dan

#### Scenario: Nothing completed
- **WHEN** no colour would be completed
- **THEN** the summary says only what each side gives

#### Scenario: Empty offer
- **WHEN** both sides are empty
- **THEN** Send offer can't be used and says to choose something first
