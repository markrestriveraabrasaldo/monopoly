# game-animation Specification Delta

## ADDED Requirements

### Requirement: Full colour celebration
When a player comes to own every place of a colour, the board SHALL light up that colour's signs, name the player and the colour, and say that rent is doubled on places without houses and that houses can be built. It SHALL take at most 2 seconds.

#### Scenario: Bought the last place
- **WHEN** Ben buys Quiapo and now owns all of Sky
- **THEN** the three Sky signs light up and the board says Ben completed Sky and what that means

#### Scenario: Mortgaged place in the colour
- **WHEN** one place of the completed colour is mortgaged
- **THEN** the board says the colour is complete and that its mortgage must be lifted before building

#### Scenario: Two colours in one trade
- **WHEN** one trade completes a colour for each trader
- **THEN** both are shown, one after the other

#### Scenario: Refresh
- **WHEN** the board is refreshed after the colour was completed
- **THEN** nothing is replayed

#### Scenario: Motion off
- **WHEN** motion is Off
- **THEN** the same words appear without movement

### Requirement: Presinto moments
The board SHALL show bars opening when a player gets out of Presinto, with how they got out, and bars staying shut with the number of tries used when they miss.

#### Scenario: Out by doubles
- **WHEN** Ana rolls doubles in Presinto
- **THEN** the bars open, the board says doubles got Ana out, and Ana's vehicle moves

#### Scenario: Missed
- **WHEN** Ana misses on her first try
- **THEN** the bars stay shut and the board says 1 of 3 tries used

#### Scenario: Third miss
- **WHEN** Ana misses on her third try
- **THEN** the board says Ana pays ₱500 and moves by that roll

#### Scenario: Motion off
- **WHEN** motion is Off
- **THEN** the same words appear without movement

### Requirement: A place that is not bought
When a player does not buy and no auction follows, the board SHALL show briefly that the place was not sold and can still be bought later.

#### Scenario: Not bought
- **WHEN** Ana doesn't buy Paco and auctions are off
- **THEN** the board says Paco was not sold and the next player to land there can buy it, with no stamp

#### Scenario: Auction follows
- **WHEN** Ana doesn't buy Paco and auctions are on
- **THEN** the not-sold sign is not shown
