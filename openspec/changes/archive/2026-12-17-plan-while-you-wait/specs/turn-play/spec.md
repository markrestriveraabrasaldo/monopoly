## MODIFIED Requirements

### Requirement: Waiting players are told they can trade
While it is another player's turn, the phone SHALL say whose turn it is and that the player can plan houses and mortgages in Properties or trade with anyone, and SHALL offer a button to do so. If offers wait for an answer, it SHALL say that instead. No message SHALL suggest which trade to make.

#### Scenario: Nothing pending
- **WHEN** it is Ana's turn and Ben has no offers
- **THEN** Ben's phone says he can plan houses and mortgages in Properties or trade with anyone while he waits

#### Scenario: Offers pending
- **WHEN** two offers wait for Ben during Ana's turn
- **THEN** Ben's phone says 2 offers are waiting for an answer in Trade

#### Scenario: Trading not possible
- **WHEN** the game is paused or an auction runs
- **THEN** the phone says that instead and offers no trade button
