# turn-play Specification Delta

## MODIFIED Requirements

### Requirement: Telling players what is happening
The system SHALL show, on the current player's phone, one plain line saying what they can do right now, and on every other phone what they may do while waiting. After doubles the phone and board SHALL say the player rolls again; in detention they SHALL list the ways out and number each try for doubles out of the maximum. History lines SHALL say why a player rolls again, went to detention, stayed there or got out.

#### Scenario: Doubles explained
- **WHEN** the current player rolls doubles and still owes a roll
- **THEN** their phone says "Doubles! Roll again" and warns when one more double sends them to detention, and the board shows the same under the turn banner

#### Scenario: Detention choices explained
- **WHEN** a detained player's turn starts and they have not rolled
- **THEN** their phone lists paying the release fee, using a release card if they hold one, and rolling for doubles, and the roll button shows the try number such as "try 2 of 3"

#### Scenario: Waiting player told what they may do
- **WHEN** it is another player's turn
- **THEN** the phone says whose turn it is and that the player may look at their properties or trade with anyone, and does not say they can build or mortgage now

#### Scenario: Why history lines
- **WHEN** a player rolls doubles three times, misses a try in detention, or gets out of detention
- **THEN** the history says so in words, with the try number or how they got out

#### Scenario: No hint that contradicts the server
- **WHEN** a player cannot act (game paused or not in the game)
- **THEN** the phone shows that state instead of an action hint, and no hint ever names an action the server would refuse at that moment

#### Scenario: Offers waiting on the player's turn
- **WHEN** it is Ana's turn, Ana still has to roll, and two trade offers are waiting
- **THEN** Ana's phone still says to roll the dice, and the Trade tab shows 2, with no notice

#### Scenario: Offer waiting for a player who is not on turn
- **WHEN** Ana, on turn, sends Bob an offer
- **THEN** Bob's phone says Ana sent an offer and to answer it in Trade

### Requirement: Turn timer
The system SHALL run a visible countdown for the current player's turn when the turn timer is on, restarting it each time the player earns another roll. When it reaches zero the system SHALL finish the turn automatically and safely: roll if a roll is owed, decline any purchase, pay what is owed, and end the turn. The timer SHALL NOT run in a pause, an auction, or while the current player is disconnected.

#### Scenario: Timer expires before rolling
- **WHEN** the turn timer reaches zero and the current player has not rolled
- **THEN** the server rolls for them, resolves the square without buying anything, ends the turn, and adds one to that player's count of auto-played turns

#### Scenario: Timer expires on a purchase decision
- **WHEN** the turn timer reaches zero while the current player is deciding whether to buy
- **THEN** the purchase is declined, the place is auctioned if auctions are on, and then the turn ends

#### Scenario: Timer switched off
- **WHEN** the host set the turn timer to off in the lobby
- **THEN** no countdown is shown and turns are never finished automatically by time

#### Scenario: A client cannot extend the timer
- **WHEN** a client sends a request to reset or extend the turn timer
- **THEN** the request is refused and the countdown is unchanged

## ADDED Requirements

### Requirement: Waiting players are told they can trade
While it is another player's turn, the phone SHALL say whose turn it is and that the player can trade with anyone, and SHALL offer a button to do so. If offers wait for an answer, it SHALL say that instead. No message SHALL suggest which trade to make.

#### Scenario: Nothing pending
- **WHEN** it is Ana's turn and Ben has no offers
- **THEN** Ben's phone says he can look at his properties or trade with anyone while he waits

#### Scenario: Offers pending
- **WHEN** two offers wait for Ben during Ana's turn
- **THEN** Ben's phone says 2 offers are waiting for an answer in Trade

#### Scenario: Trading not possible
- **WHEN** the game is paused or an auction runs
- **THEN** the phone says that instead and offers no trade button
