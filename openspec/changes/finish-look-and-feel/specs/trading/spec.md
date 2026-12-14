## MODIFIED Requirements

### Requirement: Trade privacy
The system SHALL send the contents of an open offer only to its two parties. When a trade completes, the board and every phone SHALL announce the parties, the properties and cards exchanged, and whether cash was part of the deal, and SHALL NOT show any cash amount except on the two traders' own phones. Each trader's phone SHALL show what they gave and what they got, including the cash amounts, and the 10 percent fee for any mortgaged property they received with the reason for it.

#### Scenario: Offer is private
- **WHEN** an offer is open between Ana and Ben
- **THEN** no other phone and not the board receives its contents

#### Scenario: Completed trade announced without cash
- **WHEN** Ana gives Pasay and 500 in cash to Mark for MRT-3 Ayala
- **THEN** the board and every other phone say "Ana gave Pasay + cash · Mark gave MRT-3 Ayala" and no amount of the trade's cash appears on them

#### Scenario: Trade without cash
- **WHEN** a trade with no cash on either side completes
- **THEN** the announcement does not mention cash

#### Scenario: Traders see the whole deal
- **WHEN** that trade completes
- **THEN** Ana's phone says she gave Pasay and 500 and got MRT-3 Ayala, Mark's phone says he gave MRT-3 Ayala and got Pasay and 500, and no other device receives the 500

#### Scenario: Fee explained to the receiver
- **WHEN** a trader receives a mortgaged property and pays the 10 percent fee
- **THEN** their phone says how much the fee was, that it is charged because the property is mortgaged, and that the property earns no rent until the mortgage is lifted

#### Scenario: Third party cannot read an offer
- **WHEN** a player who is not a party to the open offer requests its details
- **THEN** the request is refused
