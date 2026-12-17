# auctions Specification

## Purpose

Sell a place that nobody bought to the highest bidder: when an auction starts, who can bid and how much, its clock, how it ends, and what the TV and the phones show meanwhile.

## Requirements

### Requirement: When an auction starts
When auctions are on and the current player does not buy the unowned place they landed on, by choice or because the turn timer ran out, the system SHALL auction it at once. The turn timer SHALL stop until the auction is over.

#### Scenario: Player says no
- **WHEN** Ana lands on Sampaloc and chooses Don't buy
- **THEN** an auction for Sampaloc starts, and the TV and every phone say that Ana didn't buy it, so anyone can bid

#### Scenario: Can't afford it
- **WHEN** Ana has less than the price and chooses Don't buy
- **THEN** the auction starts the same way and nothing says Ana couldn't afford it

#### Scenario: Turn timer runs out
- **WHEN** the turn timer reaches zero on the purchase decision
- **THEN** the auction runs and the turn ends after it

#### Scenario: After doubles
- **WHEN** Ana rolled doubles before the auction
- **THEN** Ana rolls again when the auction is over

#### Scenario: Auctions off
- **WHEN** the host turned auctions off and Ana doesn't buy
- **THEN** no auction starts and the place stays unowned

### Requirement: Bidding
Every player in the game who owes nothing SHALL be able to bid from their phone, including the player who did not buy. The first bid SHALL be at least ₱100, each later bid at least ₱100 above the highest, in whole units of play money, and never above the bidder's cash. A player who passes SHALL NOT bid again in that auction.

#### Scenario: Raising
- **WHEN** the highest bid is Ben's ₱400 and Carla taps +₱100
- **THEN** Carla holds the highest bid at ₱500 and every screen shows it

#### Scenario: Two at the same time
- **WHEN** Ben and Carla both send ₱500
- **THEN** the first to arrive is taken and the other phone says ₱500 was already bid and shows the new amount

#### Scenario: More than their cash
- **WHEN** a bid is above the bidder's cash
- **THEN** it is refused, only that phone says so, and no other device is told

#### Scenario: Malformed bid
- **WHEN** a bid is negative, fractional or below the lowest allowed
- **THEN** it is refused and nothing changes

#### Scenario: Already highest
- **WHEN** the highest bidder bids again
- **THEN** it is refused and the phone says they hold the highest bid

#### Scenario: Not allowed to bid
- **WHEN** the board, a device without a seat, a player who is out, or a player who owes money sends a bid
- **THEN** it is refused and the auction is unchanged

#### Scenario: Bidding for someone else
- **WHEN** a phone sends a bid naming another seat
- **THEN** the other seat's bid and cash are unchanged

### Requirement: Auction clock
An auction SHALL start with 15 seconds. A bid SHALL leave at least 8 seconds, and no auction SHALL last more than 90 seconds. The clock SHALL stop while the game is paused and SHALL NOT count time the server was unavailable.

#### Scenario: Late bid
- **WHEN** a bid arrives with 2 seconds left
- **THEN** 8 seconds are left

#### Scenario: The longest auction
- **WHEN** players keep raising for 90 seconds
- **THEN** the auction ends and the highest bidder wins

#### Scenario: Too late
- **WHEN** a bid arrives after the server ended the auction
- **THEN** it is refused with "The auction is over"

#### Scenario: Host pauses
- **WHEN** the host pauses during an auction
- **THEN** the clock stops, bids are refused, and it carries on from the same time

#### Scenario: Server restart
- **WHEN** the server restarts during an auction
- **THEN** the highest bid and the time left are the same as before

### Requirement: How an auction ends
When time is up, or everyone who may bid except the highest bidder has passed, the highest bidder SHALL pay the bank their bid and own the place. With no bids the place SHALL stay unowned.

#### Scenario: Won
- **WHEN** Carla holds the highest bid of ₱500 when time is up
- **THEN** ₱500 leaves Carla's cash, she owns Sampaloc, and the TV says who won it and for how much

#### Scenario: Everyone else passes
- **WHEN** Ben and Dan pass and Ana passes while Carla holds the highest bid
- **THEN** the auction ends at once

#### Scenario: Nobody bids
- **WHEN** time runs out without a bid
- **THEN** the TV and phones say nobody wanted it and it stays with the bank

#### Scenario: Highest bidder leaves
- **WHEN** the highest bidder leaves the game
- **THEN** their bid is removed, bidding starts again at ₱100 with 15 seconds, and the screens say why

#### Scenario: Highest bidder offline
- **WHEN** the highest bidder's phone is disconnected when time is up
- **THEN** they still win and pay

#### Scenario: Game clock runs out
- **WHEN** the game time limit is reached during an auction
- **THEN** the auction finishes before the game ends

### Requirement: Nothing else happens during an auction
While an auction runs, the system SHALL refuse rolling, ending the turn, building, selling, mortgaging, and sending or answering trades, and SHALL say that the auction comes first. Open trade offers SHALL stay open.

#### Scenario: Trying to trade
- **WHEN** Ana accepts an offer during an auction
- **THEN** it is refused, the phone says to wait for the auction, and the offer is still there after it

#### Scenario: Trying to raise cash
- **WHEN** Ben mortgages a place during an auction
- **THEN** it is refused and Ben's cash is unchanged

### Requirement: Auctions after a bankruptcy to the bank
When auctions are on and a player goes bankrupt owing the bank, their places SHALL be auctioned one after another in board order, without buildings or mortgages, before the next turn starts. The host SHALL be able to skip the ones that are left.

#### Scenario: Three places
- **WHEN** Dan goes bankrupt to the bank with 3 places
- **THEN** the TV says 3 places are up for auction and shows which one of 3 is on now

#### Scenario: Host skips
- **WHEN** the host taps Skip the rest and confirms
- **THEN** the current auction finishes, the others stay unowned and the next turn starts

#### Scenario: Someone else tries to skip
- **WHEN** a player who is not the host sends a skip
- **THEN** it is refused

#### Scenario: The game is over
- **WHEN** the bankruptcy leaves one player
- **THEN** no auction starts and the winner is shown

#### Scenario: Player left or was removed
- **WHEN** a player leaves or is removed
- **THEN** their places become unowned without an auction

### Requirement: Everyone can follow an auction
The TV SHALL show the place, its price, the highest bid, who holds it, the time left and what to do. Every phone SHALL show the same on any tab, with bid buttons and the player's own cash only on their own phone. Purchases by auction SHALL appear in the history.

#### Scenario: New to auctions
- **WHEN** the first auction of a game starts
- **THEN** the TV and phones say to bid on the phone and that the highest bid wins

#### Scenario: Outbid
- **WHEN** Carla bids more than Ben
- **THEN** Ben's phone says Carla has the highest bid and offers to bid more

#### Scenario: Can't bid more
- **WHEN** the lowest next bid is above Ben's cash
- **THEN** only Ben's phone says he can't bid more, and the TV says nothing about it

#### Scenario: Player who owes money
- **WHEN** a player who owes the bank opens their phone
- **THEN** it says they can watch but not bid until they have paid

#### Scenario: Cash stays secret
- **WHEN** an auction starts, runs and ends
- **THEN** no device receives another player's cash

### Requirement: Games started before auctions
A game that was already running before this change SHALL carry on without auctions.

#### Scenario: Update during a game
- **WHEN** a running game is opened after the update and a player doesn't buy
- **THEN** the place stays unowned and no auction starts

### Requirement: Promised cash can't be bid
The system SHALL refuse a bid above the player's cash minus what they promised in agreed trades, and their own phone SHALL say how much is promised. No other device SHALL learn it.

#### Scenario: Bidding with a trade agreed
- **WHEN** Ben has ₱2,000 and promised ₱500 to Dan
- **THEN** Ben can bid up to ₱1,500, and Ben's phone says ₱500 is promised

#### Scenario: Bidding too much
- **WHEN** Ben's phone sends a bid of ₱1,600
- **THEN** it is refused, and only Ben's phone is told why
