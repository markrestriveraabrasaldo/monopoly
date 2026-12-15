# trading Specification

## Purpose

Lets two players privately agree to exchange properties, cash and release cards from their phones, under tournament-style limits that keep trading orderly and hard to spam.

## Requirements

### Requirement: Who may trade and when
The system SHALL allow a trade offer only between two players who are both in the game, and only when one of them is the player whose turn it is. The system SHALL refuse offers while the game is paused.

#### Scenario: Current player proposes
- **WHEN** the current player sends an offer to another player
- **THEN** the offer is delivered to that player's phone

#### Scenario: Another player proposes to the current player
- **WHEN** a player who is not the current player sends an offer to the current player
- **THEN** the offer is delivered to the current player's phone

#### Scenario: Neither party is the current player
- **WHEN** a player sends an offer to another player and neither of them is the current player
- **THEN** the offer is refused

#### Scenario: Offer to a player who is out
- **WHEN** a player sends an offer to someone who is bankrupt, removed or has left
- **THEN** the offer is refused

### Requirement: Offer contents
The system SHALL accept an offer only if each side gives things it owns: any of its properties, an amount of its cash from 0 up to its balance in whole units, and any release cards it holds. An offer SHALL be refused if it includes a property whose colour set has any building, or if both sides give nothing. Promises of future money or rent SHALL NOT be expressible.

#### Scenario: Valid offer
- **WHEN** a player offers one of their unbuilt properties plus 100 in cash for one of the other player's unbuilt properties
- **THEN** the offer is accepted for delivery

#### Scenario: Offering what you do not own
- **WHEN** an offer lists a property or card on the proposer's side that the proposer does not own
- **THEN** the offer is refused

#### Scenario: Cash beyond balance or invalid amount
- **WHEN** an offer includes cash that is negative, fractional, or more than the giving player's balance
- **THEN** the offer is refused, and the refusal sent to the proposer does not reveal the other player's balance

#### Scenario: Property in a built set
- **WHEN** an offer includes a property whose colour set has a building on any property
- **THEN** the offer is refused

#### Scenario: Empty offer
- **WHEN** an offer gives nothing on either side
- **THEN** the offer is refused

### Requirement: One open offer at a time
The system SHALL allow at most one open offer in the room at any time. An open offer SHALL be cancelled automatically when the turn ends, when the turn timer finishes the turn, or when either party leaves the game.

#### Scenario: Second offer while one is open
- **WHEN** any player sends an offer while another offer is open
- **THEN** the new offer is refused

#### Scenario: Offer cancelled at end of turn
- **WHEN** the current player's turn ends while an offer is open
- **THEN** the offer is cancelled and both parties are told

#### Scenario: Proposer withdraws
- **WHEN** the proposer withdraws their open offer
- **THEN** the offer is closed and a new offer may be sent

### Requirement: Responding to an offer
The system SHALL let only the recipient accept, decline or counter an open offer. Accepting SHALL require a confirmation step. A counter SHALL replace the open offer with a new one in the opposite direction.

#### Scenario: Recipient accepts
- **WHEN** the recipient accepts and confirms
- **THEN** all listed properties, cash and cards change hands at once and the offer is closed

#### Scenario: Recipient declines
- **WHEN** the recipient declines
- **THEN** nothing changes hands and the offer is closed

#### Scenario: Recipient counters
- **WHEN** the recipient sends a counter-offer
- **THEN** the original offer is closed and the counter is delivered to the original proposer as the open offer

#### Scenario: Someone else responds
- **WHEN** a player who is not the recipient sends an accept, decline or counter for the open offer
- **THEN** the response is refused and the offer is unchanged

#### Scenario: Offer no longer valid at acceptance
- **WHEN** the recipient accepts but either side no longer owns everything listed or no longer has the cash
- **THEN** the trade is refused, nothing changes hands, and the offer is closed

### Requirement: Mortgaged properties in a trade
The system SHALL allow mortgaged properties to be traded and SHALL charge the receiving player 10 percent of the mortgage value, rounded up, to the bank when the trade completes. The property SHALL stay mortgaged.

#### Scenario: Mortgaged property changes hands
- **WHEN** a trade that includes a mortgaged property is accepted
- **THEN** the receiver pays 10 percent of its mortgage value to the bank and owns the property still mortgaged

#### Scenario: Receiver cannot cover the fee
- **WHEN** accepting would leave the receiver unable to pay the 10 percent fee after the trade's cash is exchanged
- **THEN** the trade is refused and nothing changes hands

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

### Requirement: Rent money cannot be traded away
A trade SHALL NOT complete if a player who owes rent holds enough to pay it before the trade and would not after it, counting any mortgage fee they would pay.

#### Scenario: Trade that keeps the rent covered
- **WHEN** a player who owes 1,200 rent and holds 1,500 completes a trade that leaves them with 1,300
- **THEN** the trade completes and the rent is still theirs to pay

#### Scenario: Trade that would leave them short
- **WHEN** a trade would leave that player with less than the rent they owe
- **THEN** nothing changes hands, the offer is closed, and the other player is told only that the trade could not go through

#### Scenario: Player who is still short
- **WHEN** a player who owes rent and does not yet hold enough trades to raise money
- **THEN** the trade follows the normal trading rules
