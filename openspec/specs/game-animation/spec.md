# game-animation Specification

## Purpose

Sets out how public game events are shown as motion on the shared board screen: what moves, how long it may take, how the board catches up, and how it behaves on slow screens, so the board is lively but never late or wrong.

## Requirements

### Requirement: Dice and token movement
When a player rolls, the board SHALL show two dice tumbling and settling on the rolled values, then move that player's token one square at a time along the route to its new square. A token sent backwards SHALL move backwards, and a token sent to Presinto SHALL travel straight there without passing Kilometer Zero.

#### Scenario: Normal roll
- **WHEN** a player on Tondo rolls 3 and 4
- **THEN** the dice settle showing 3 and 4 and the token visits each of the next 7 squares in order before stopping

#### Scenario: Going back
- **WHEN** a card moves a player back 3 squares
- **THEN** the token moves backwards through 3 squares

#### Scenario: Sent to Presinto
- **WHEN** a player is sent to Presinto
- **THEN** the token travels directly to Presinto and the Kilometer Zero payout is not shown

#### Scenario: Token's player no longer in the game
- **WHEN** a movement is due for a player who has just left the game
- **THEN** no movement is shown for that player and the next event proceeds

### Requirement: Landing and turn change
After a token stops, the board SHALL show the landed square as a large sign in the centre. When the turn passes, the board SHALL highlight the next player's placard and change the turn banner.

#### Scenario: Landing on a district
- **WHEN** a token stops on Quiapo
- **THEN** the centre shows Quiapo as a large sign

#### Scenario: Turn passes
- **WHEN** a player ends their turn
- **THEN** the next player's placard becomes the highlighted one and the banner names them

#### Scenario: Turn passes to a disconnected player
- **WHEN** the next player is offline
- **THEN** the banner still names them and their placard shows both the turn highlight and the offline mark

### Requirement: Public payments
For rent, tax, card payments and the Kilometer Zero payout, the board SHALL show coins travelling between the placards or the bank together with the amount, which is already public. The board SHALL NOT show any player's balance or a running total while doing so.

#### Scenario: Rent paid
- **WHEN** one player pays another 560 in rent
- **THEN** coins travel from the payer's placard to the owner's and the amount 560 is shown

#### Scenario: No balance revealed
- **WHEN** any payment animation plays
- **THEN** no cash balance for any player appears on the board at any moment

#### Scenario: Trade with cash
- **WHEN** a trade that includes cash completes
- **THEN** the board shows no coins and no amount for it

### Requirement: Property and card moments
The board SHALL show a stamp of the owner's badge on a purchase, a building appearing on a build, a sign turning to its faded side on a mortgage and back when lifted, a card turning over with its text when drawn, and handcuffs closing when a player is caught by Huli Ka!.

#### Scenario: Purchase
- **WHEN** a player buys Paco
- **THEN** that player's badge is stamped onto the Paco sign

#### Scenario: Card drawn
- **WHEN** a player draws a Tsismis card
- **THEN** a card turns over in the centre and shows that card's text

#### Scenario: Declined purchase
- **WHEN** a player declines to buy the property they landed on
- **THEN** no stamp is shown and the sign stays unowned

### Requirement: Time budget
The animation for one ordinary turn (roll, move, land, and one payment or purchase) SHALL finish within 4 seconds of the board receiving it. The server SHALL NOT wait for any animation: a player may act as soon as the rules allow.

#### Scenario: Ordinary turn
- **WHEN** a player rolls, lands on an owned district and pays rent
- **THEN** all animation for it has finished within 4 seconds

#### Scenario: Acting during an animation
- **WHEN** the next player rolls while the previous turn's animation is still playing
- **THEN** the roll is accepted at once and the board plays the new animation after the current one

### Requirement: Catching up
When events arrive faster than they can be shown, the board SHALL queue them in order, then shorten them, then skip them, so that it is never more than 6 seconds behind the game. After any queue is finished or skipped, the board SHALL show exactly the current public state.

#### Scenario: Burst of events
- **WHEN** 30 events arrive within 1 second
- **THEN** within 6 seconds the board shows the same positions, owners and buildings as the current public state

#### Scenario: Events out of step with the board
- **WHEN** an event refers to a square, player or position that does not match what the board is showing
- **THEN** the board drops its queue, shows the current public state and continues from there

### Requirement: Recovery after refresh
A board that is opened, refreshed or reconnected SHALL show the current public state immediately and SHALL NOT replay events from before it connected.

#### Scenario: Refresh mid-animation
- **WHEN** the board is refreshed while a token is moving
- **THEN** the reloaded board shows the token on its final square with no replay

#### Scenario: Reconnect after a long gap
- **WHEN** the board reconnects after missing several turns
- **THEN** it shows the current state at once and animates only events that arrive afterwards

### Requirement: Simple and off modes
The board SHALL offer a control to turn animation off. With animation off, or on a device set to reduce motion, changes SHALL appear at once or with a plain fade. A board that cannot keep a smooth frame rate SHALL switch itself to simple motion. No effect SHALL flash more than 3 times a second in any mode.

#### Scenario: Animations off
- **WHEN** the board's animation control is off and a player rolls
- **THEN** the dice values and the token's new square appear at once with no movement

#### Scenario: Reduce-motion device
- **WHEN** the board runs on a device set to reduce motion
- **THEN** tokens do not travel square by square and nothing shakes or bounces

#### Scenario: Slow screen
- **WHEN** the board's frame rate stays low during animation
- **THEN** the board switches to simple motion and the game remains playable

#### Scenario: Paused game
- **WHEN** the host pauses the game
- **THEN** no animation keeps repeating while it is paused

### Requirement: Animation reveals nothing new
Animation SHALL be built only from the public state and public events the device already receives. It SHALL NOT cause any device to receive or display another player's cash, held cards, or trade contents.

#### Scenario: Board during a private trade
- **WHEN** two players complete a trade
- **THEN** the board shows that a trade happened and which properties moved, and nothing about cash or held cards

#### Scenario: Another phone's private events
- **WHEN** one player's cash changes
- **THEN** no other player's phone animates or displays that change
