# trading Specification Delta

## MODIFIED Requirements

### Requirement: Who may trade and when
The system SHALL allow a trade offer between any two players who are both in the game, at any time during play, also when neither of them is on turn. The system SHALL refuse offers while the game is paused or an auction runs.

#### Scenario: Current player proposes
- **WHEN** the current player sends an offer to another player
- **THEN** the offer is delivered to that player's phone

#### Scenario: Another player proposes to the current player
- **WHEN** a player who is not the current player sends an offer to the current player
- **THEN** the offer is delivered to the current player's phone

#### Scenario: Neither party is the current player
- **WHEN** it is Ana's turn and Ben sends Dan an offer
- **THEN** the offer is delivered to Dan's phone, and Dan can accept, decline or counter it during Ana's turn

#### Scenario: Offer to a player who is out
- **WHEN** a player sends an offer to someone who is bankrupt, removed or has left
- **THEN** the offer is refused

#### Scenario: Offer during a pause
- **WHEN** a player sends an offer while the game is paused
- **THEN** it is refused and the phone says the game is paused

## ADDED Requirements

### Requirement: Offers stay open for one round
The system SHALL allow at most one open offer between the same two players, in either direction, and any number of open offers in all. An offer SHALL stay open for as many ended turns as there were players in the game when it was sent, and the phones of both its players SHALL say how many turns are left. A counter SHALL start a new full round. When a player leaves or goes out, only offers they are part of SHALL be cancelled. An extra roll from doubles SHALL NOT count as a turn.

#### Scenario: Several players offer
- **WHEN** Ben and Carla each send Ana an offer
- **THEN** both are open, and Ana's phone lists both

#### Scenario: Second offer while one is open
- **WHEN** Ben has an open offer with Ana and either of them sends another to the other
- **THEN** the new offer is refused, and the phone says to answer or withdraw the open one first

#### Scenario: Offer survives the end of a turn
- **WHEN** Ben sends Dan an offer in a game of four and Ana's turn ends
- **THEN** the offer is still open, and both phones say it is open for 3 more turns

#### Scenario: Offer runs out
- **WHEN** four turns have ended since Ben sent it and Dan has not answered
- **THEN** it closes, and the phones of Ben and Dan say it closed because a full round passed

#### Scenario: Proposer withdraws
- **WHEN** Ben withdraws their open offer
- **THEN** only that offer closes, and Ben may send a new one

#### Scenario: A trader goes out
- **WHEN** Ben leaves the game while Ben and Carla have open offers with Ana
- **THEN** Ben's offer is cancelled and Carla's stays open

#### Scenario: Reconnecting
- **WHEN** Ana's phone reloads while three offers are open
- **THEN** it shows the same three offers

### Requirement: Trades between waiting players happen after the turn
When an offer between two players who are not on turn is accepted, the system SHALL hold the trade as agreed and SHALL complete it when the current player's whole turn ends, before the next turn starts. Until then nothing SHALL change hands. A trade with the current player SHALL complete at once. An agreed trade SHALL NOT be taken back by either player. Both traders' phones SHALL say that it is agreed and when it will happen.

#### Scenario: Agreed during someone's turn
- **WHEN** Dan accepts Ben's offer of ₱500 for Malate during Ana's turn
- **THEN** Dan still owns Malate, and both phones say the trade happens when Ana's turn ends

#### Scenario: The turn ends
- **WHEN** Ana's turn ends
- **THEN** Ben owns Malate, Dan has the ₱500, and only then Ben's turn starts

#### Scenario: Landing there before the trade happens
- **WHEN** Ana lands on Malate in that same turn
- **THEN** Ana pays the rent to Dan, who still owns it

#### Scenario: Doubles
- **WHEN** Ana rolls doubles after the trade was agreed
- **THEN** the trade waits until Ana's whole turn is over

#### Scenario: Trade with the player on turn
- **WHEN** Ana, on turn, accepts an offer from Ben
- **THEN** everything changes hands at once

#### Scenario: A trader can no longer pay
- **WHEN** Ben no longer has the ₱500 when Ana's turn ends
- **THEN** nothing changes hands, both phones say the trade could not go through, and Dan is not told Ben's cash

#### Scenario: A trader goes out
- **WHEN** Dan leaves the game before Ana's turn ends
- **THEN** the trade is cancelled and Ben's phone says why

#### Scenario: Last turn of the game
- **WHEN** the final turn ends with a trade agreed
- **THEN** the trade happens first and the winner is worked out after it

#### Scenario: Restart
- **WHEN** the server restarts with a trade agreed
- **THEN** the trade still happens when the turn ends

### Requirement: What is agreed is reserved
Places, release cards and cash in an agreed trade SHALL NOT be used in another offer, and its places SHALL NOT be mortgaged, have their mortgage lifted or be built on until the trade has happened or is cancelled. A player who owes money SHALL still be able to mortgage a promised place to pay it, and that SHALL cancel the trade. Cash SHALL still be taken for rent, fees and cards. Other open offers with those places or cards SHALL close, and their players SHALL be told that the place is promised.

#### Scenario: Same place promised twice
- **WHEN** Ben and Carla both ask Dan for Malate and Dan accepts Ben's offer
- **THEN** Carla's offer closes and Carla's phone says Malate is promised in another trade

#### Scenario: Offering a promised place
- **WHEN** Dan tries to put Malate in another offer
- **THEN** its card is greyed and says it is promised in an agreed trade, and the server refuses it if sent anyway

#### Scenario: Debt before the trade
- **WHEN** Dan promised Malate and must mortgage it to pay the bank before the turn ends
- **THEN** the mortgage goes through, the trade is cancelled, and both traders are told that Malate is now mortgaged

### Requirement: Agreed trades stay private until they happen
Until an agreed trade happens, the system SHALL tell the board and other phones only which two players have agreed, and never what is in it.

#### Scenario: Someone else looks
- **WHEN** Ben and Dan have agreed and Carla's phone or the board asks for the details
- **THEN** it receives only that Ben and Dan have agreed

### Requirement: The Trade page lists every offer and agreed trade
The phone SHALL list agreed trades first, then offers for the player, then offers they sent, then offers that closed in this turn or the one before, with the reason. It SHALL offer a new trade with every player in the game they have no open offer or agreed trade with. The Trade tab SHALL show how many offers wait for an answer. The board SHALL say who has an offer open with the player on turn.

#### Scenario: Choosing
- **WHEN** Ana opens Trade with three offers waiting
- **THEN** each shows who it is from, what Ana gets and gives, how long it stays open, and its own Accept, Decline and Counter

#### Scenario: Waiting player
- **WHEN** it is Ana's turn and Ben opens Trade
- **THEN** Ben's phone lists Ana, Carla and Dan to trade with, and says Ben can trade with anyone while waiting

#### Scenario: Agreed trade
- **WHEN** Ben and Dan have agreed during Ana's turn
- **THEN** both phones show what each gives and that it happens when Ana's turn ends, without a Withdraw button

#### Scenario: Many offers on the board
- **WHEN** more than three players have an open offer with Ana
- **THEN** the board says how many players are trading with Ana

## REMOVED Requirements

### Requirement: One open offer per pair
**Reason**: Offers no longer close when the turn ends. "Offers stay open for one round" replaces it and keeps the limit of one open offer for the same two players.
**Migration**: Offers in saved games get a full round.

### Requirement: Players see every offer that concerns them
**Reason**: It limits trading to the player on turn. "The Trade page lists every offer and agreed trade" replaces it.
**Migration**: None.
