# auctions Specification Delta

## ADDED Requirements

### Requirement: Promised cash can't be bid
The system SHALL refuse a bid above the player's cash minus what they promised in agreed trades, and their own phone SHALL say how much is promised. No other device SHALL learn it.

#### Scenario: Bidding with a trade agreed
- **WHEN** Ben has ₱2,000 and promised ₱500 to Dan
- **THEN** Ben can bid up to ₱1,500, and Ben's phone says ₱500 is promised

#### Scenario: Bidding too much
- **WHEN** Ben's phone sends a bid of ₱1,600
- **THEN** it is refused, and only Ben's phone is told why
