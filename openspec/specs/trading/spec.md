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

### Requirement: One open offer per pair
The system SHALL allow any number of players to have an open offer with the current player at the same time, and SHALL allow at most one open offer between the same two players, in either direction. All open offers SHALL be cancelled when the turn ends or the turn timer finishes the turn. When a player leaves or goes out, only offers they are part of SHALL be cancelled. An extra roll from doubles SHALL NOT cancel offers.

#### Scenario: Several players offer
- **WHEN** it is Ana's turn and Bob and Carla each send Ana an offer
- **THEN** both are open, and Ana's phone lists both

#### Scenario: Second offer while one is open
- **WHEN** Bob has an open offer with Ana and either of them sends another to the other
- **THEN** the new offer is refused, and the phone says to answer or withdraw the open one first

#### Scenario: Offer cancelled at end of turn
- **WHEN** Ana's turn ends while Bob's and Carla's offers are open
- **THEN** both are cancelled, and the phones of Ana, Bob and Carla say they closed because the turn ended

#### Scenario: Proposer withdraws
- **WHEN** Bob withdraws their open offer
- **THEN** only that offer closes, and Bob may send Ana a new one

#### Scenario: A trader goes out
- **WHEN** Bob leaves the game while Bob and Carla have open offers with Ana
- **THEN** Bob's offer is cancelled and Carla's stays open

#### Scenario: Reconnecting
- **WHEN** Ana's phone reloads while three offers are open
- **THEN** it shows the same three offers

### Requirement: Responding to an offer
The system SHALL let only the recipient accept, decline or counter an open offer, and only its proposer withdraw it. Every answer SHALL name the offer it is for. Accepting SHALL require a confirmation step. A counter SHALL replace that offer with a new one in the opposite direction and SHALL leave other offers unchanged.

#### Scenario: Recipient accepts
- **WHEN** Ana accepts Bob's offer and confirms
- **THEN** everything listed in it changes hands at once and that offer is closed

#### Scenario: Recipient declines
- **WHEN** Ana declines Bob's offer while Carla's is open
- **THEN** nothing changes hands, Bob's offer is closed, and Carla's stays open

#### Scenario: Recipient counters
- **WHEN** Ana counters Bob's offer while Carla's is open
- **THEN** Bob gets Ana's counter as the open offer between them, and Carla's stays open

#### Scenario: Someone else responds
- **WHEN** a player who is not the recipient accepts, declines or counters an offer
- **THEN** the response is refused and every offer is unchanged

#### Scenario: Answer to a closed offer
- **WHEN** an answer names an offer that was withdrawn, replaced, closed or never existed
- **THEN** it is refused, nothing changes hands, no other offer is affected, and the phone says that offer is already closed

#### Scenario: Offer no longer valid at acceptance
- **WHEN** the recipient accepts but either side no longer has the cash, or cannot pay the mortgage fee
- **THEN** nothing changes hands, the offer is closed, and neither player is told the other's balance

### Requirement: Mortgaged properties in a trade
The system SHALL allow mortgaged properties to be traded and SHALL charge the receiving player 10 percent of the mortgage value, rounded up, to the bank when the trade completes. The property SHALL stay mortgaged.

#### Scenario: Mortgaged property changes hands
- **WHEN** a trade that includes a mortgaged property is accepted
- **THEN** the receiver pays 10 percent of its mortgage value to the bank and owns the property still mortgaged

#### Scenario: Receiver cannot cover the fee
- **WHEN** accepting would leave the receiver unable to pay the 10 percent fee after the trade's cash is exchanged
- **THEN** the trade is refused and nothing changes hands

### Requirement: Trade privacy
The system SHALL send the contents of an open offer only to its two parties. When a trade completes, the board and every phone SHALL announce the parties, the properties and cards exchanged, and whether cash was part of the deal, and SHALL NOT show any cash amount except on the two traders' own phones. Each trader's phone SHALL show what they gave and got, including cash amounts, and the 10 percent fee for any mortgaged property they received with the reason for it.

#### Scenario: Offer is private
- **WHEN** Bob and Carla both have an open offer with Ana
- **THEN** Bob's phone never receives the contents of Carla's offer, Carla's never receives Bob's, and the board receives neither

#### Scenario: Completed trade announced without cash
- **WHEN** Ana gives Pasay and 500 in cash to Mark for MRT-3 Ayala
- **THEN** the board and every other phone say "Ana gave Pasay + cash · Mark gave MRT-3 Ayala" and no amount of the trade's cash appears on them

#### Scenario: Trade without cash
- **WHEN** a trade with no cash on either side completes
- **THEN** the announcement does not mention cash

#### Scenario: Traders see the whole deal
- **WHEN** that trade completes
- **THEN** Ana's phone says what Ana gave and got with the 500, Mark's phone says what Mark gave and got with the 500, and no other device receives the 500

#### Scenario: Fee explained to the receiver
- **WHEN** a trader receives a mortgaged property and pays the 10 percent fee
- **THEN** their phone says how much the fee was, that it is charged because the property is mortgaged, and that the property earns no rent until the mortgage is lifted

#### Scenario: Third party cannot read an offer
- **WHEN** a player who is not a party to an open offer requests its details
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

### Requirement: Offers that can no longer happen close
The system SHALL close an open offer as soon as a property or card in it changes owner, a property in it is mortgaged or has its mortgage lifted, or its colour set gets a building, and SHALL tell both its players why. It SHALL NOT close an offer because of either player's cash.

#### Scenario: Place traded away
- **WHEN** Bob and Carla both ask Ana for Pasay and Ana accepts Bob's offer
- **THEN** Carla's offer closes, and Carla's phone says "Ana no longer has Pasay"

#### Scenario: Same place offered twice
- **WHEN** Ana offers Pasay to Bob and to Carla, and both accept at almost the same moment
- **THEN** the first to reach the server gets Pasay, and the other is told the offer closed

#### Scenario: Place mortgaged after it was offered
- **WHEN** Ana mortgages Pasay while an offer that includes it is open
- **THEN** that offer closes, and both players are told Pasay is now mortgaged

#### Scenario: Unrelated offer
- **WHEN** Ana accepts Bob's offer and Carla's offer lists none of the same things
- **THEN** Carla's offer stays open

#### Scenario: Cash drops below what an offer asks
- **WHEN** Carla's offer asks Ana for 3,000 and Ana's cash falls to 1,000
- **THEN** the offer stays open, Ana's phone alone says Ana needs more cash for it, and Carla's phone shows no change

### Requirement: Closing reasons are private
The system SHALL send the reason an offer closed only to its two parties. The board and other phones MAY show who has an open offer, but not what is in it.

#### Scenario: Closing reason is private
- **WHEN** Carla's offer closes because Pasay was traded away
- **THEN** only Carla's and Ana's phones say why, and the board and other phones learn only that the offer closed

### Requirement: Players see every offer that concerns them
The phone SHALL list offers for the player first, then offers they sent, then offers that closed in this turn or the one before, with the reason, and SHALL offer a new trade only with players they may trade with and have no open offer with. The Trade tab SHALL show how many offers wait for an answer. The phone of the player on turn SHALL say that unanswered offers close when they end their turn. The board SHALL say who is trading with the player on turn.

#### Scenario: Choosing
- **WHEN** Ana opens Trade with three offers waiting
- **THEN** each shows who it is from, what Ana gets and gives, and its own Accept, Decline and Counter

#### Scenario: Waiting player
- **WHEN** Carla has sent an offer and Bob has one open with Ana too
- **THEN** Carla's phone says it is waiting for Ana, that Ana can choose between several offers, and gives Withdraw offer

#### Scenario: Many offers on the board
- **WHEN** more than three players have an open offer with Ana
- **THEN** the board says how many players are trading with Ana

#### Scenario: Trade page in help
- **WHEN** a player opens the Trade topic in Paano 'to?
- **THEN** it says each player can have one offer open with the player on turn, and that unanswered offers close when the turn ends

#### Scenario: Two waiting players
- **WHEN** it is Ana's turn and Bob opens Trade
- **THEN** Bob's phone offers a trade only with Ana and says Carla can be traded with on Bob's or Carla's turn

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
