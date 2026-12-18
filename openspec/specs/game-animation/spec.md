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
For rent, tax, card payments, fees and the Kilometer Zero payout, the board SHALL show drawn coins travelling between the placards or the bank with the amount, which is already public. For rent, the square SHALL glow in the owner's colour with the rent shown, and more coins SHALL travel for bigger amounts (6 to 16). The board SHALL NOT show any player's balance or a running total.

#### Scenario: Rent paid
- **WHEN** one player pays another 560 in rent for Pasay
- **THEN** Pasay glows with "RENT ₱560", coins travel from the payer's placard to the owner's, the payer's placard shows "−₱560" and the owner's "+₱560"

#### Scenario: Bigger rent, more coins
- **WHEN** a rent of 1,820 is paid after a rent of 130
- **THEN** more coins travel for the 1,820 than for the 130

#### Scenario: No balance revealed
- **WHEN** any payment animation plays
- **THEN** no cash balance for any player appears on the board at any moment

#### Scenario: Trade with cash
- **WHEN** a trade that includes cash completes
- **THEN** the board shows no coins and no amount for the trade's cash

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
The animation for one ordinary turn (roll, move, land, and one payment or purchase) SHALL finish within 4 seconds of the board receiving it. The server SHALL NOT wait for any animation: it accepts an action as soon as the rules allow. The board's history and notices SHALL wait until the motion has finished, so they do not say the result first.

#### Scenario: Ordinary turn
- **WHEN** a player rolls, lands on an owned district and pays rent
- **THEN** all animation for it has finished within 4 seconds

#### Scenario: Acting during an animation
- **WHEN** the next player rolls while the previous turn's animation is still playing
- **THEN** the roll is accepted at once and the board plays the new animation after the current one

#### Scenario: The history during a move
- **WHEN** a token is still moving
- **THEN** the history does not yet say where it lands or what happens there

### Requirement: Catching up
When events arrive faster than they can be shown, the board SHALL queue them in order and play them faster, and SHALL NOT skip a move because the screen is slow. When it is far behind, a walk MAY become one move from its start to its end. After any queue is finished, the board SHALL show exactly the current public state.

#### Scenario: Slow TV
- **WHEN** a TV is still playing one roll when the next roll and its card arrive
- **THEN** it plays the dice, the walk, the card and where the card leads, faster than usual, and skips none of them

#### Scenario: Burst of events
- **WHEN** 30 events arrive within 1 second
- **THEN** the board plays them in order at a higher speed and ends on the same positions, owners and buildings as the current public state

#### Scenario: Events out of step with the board
- **WHEN** an event refers to a square, player or position that does not match what the board is showing
- **THEN** the board drops its queue, shows the current public state and continues from there

### Requirement: Recovery after refresh
A board that is opened or refreshed SHALL show the current public state immediately and SHALL NOT replay events from before. A board that loses its connection, or whose page is hidden, for up to 90 seconds SHALL play what it missed, and its history SHALL list it. After a longer gap it SHALL show the current public state at once.

#### Scenario: Refresh mid-animation
- **WHEN** the board is refreshed while a token is moving
- **THEN** the reloaded board shows the token on its final square with no replay

#### Scenario: Short connection drop
- **WHEN** the board's connection drops just before a roll and is back a few seconds later
- **THEN** the board plays the dice, the walk and what happened there, and the history lists them

#### Scenario: Hidden page
- **WHEN** the board's page is hidden during a roll and shown again within 90 seconds
- **THEN** the board goes on from where it was and plays the roll

#### Scenario: Reconnect after a long gap
- **WHEN** the board reconnects after more than 90 seconds
- **THEN** it shows the current state at once and animates only events that arrive afterwards

#### Scenario: Nothing private in a replay
- **WHEN** a board or phone gets the events it missed
- **THEN** they are the same public events every screen got, with no other player's cash or offers

### Requirement: Simple and off modes
The board SHALL offer three motion levels, and the settings SHALL say what each does. Full SHALL play every effect. Off SHALL show changes at once or with a plain fade. A device set to reduce motion SHALL show Simple with plain fades only. Results SHALL always be stated in words. A board that stays slow even with its extras trimmed SHALL switch to Simple and say so. Nothing SHALL flash over 3 times a second.

#### Scenario: Animations off
- **WHEN** motion is Off and a player rolls
- **THEN** the dice values and the token's new square appear at once with no movement

#### Scenario: Winner with motion off
- **WHEN** motion is Off and the game ends
- **THEN** the plate, reason and results appear at once with no parade, confetti or fireworks

#### Scenario: Simple bankruptcy
- **WHEN** motion is Simple and a player goes bankrupt
- **THEN** the strip, badge changes and grey placard show, and no tow truck or smoke plays

#### Scenario: Reduce-motion device
- **WHEN** the board runs on a device set to reduce motion
- **THEN** tokens do not travel, no coins or confetti move, and nothing shakes, bounces or idles, also after someone picks Simple

#### Scenario: Slow screen
- **WHEN** the board is still slow for three checks in a row after its extras were trimmed
- **THEN** the board switches to Simple, says this screen was struggling and that Full can be chosen again in Settings, and the game remains playable

#### Scenario: Full chosen by hand
- **WHEN** the host or the board chooses Full after the board reduced its motion
- **THEN** Full plays with every extra and the board does not reduce it again until it is reloaded

#### Scenario: Paused game
- **WHEN** the host pauses the game
- **THEN** no animation keeps repeating while it is paused

### Requirement: Animation reveals nothing new
Animation SHALL be built only from the public state and public events the device already receives. It SHALL NOT cause any device to receive or display another player's cash, held cards, or trade cash amounts. The board MAY show that a trade included cash, without the amount.

#### Scenario: Board during a private trade
- **WHEN** two players complete a trade
- **THEN** the board shows that a trade happened, which properties and cards moved and whether cash was included, and nothing about the cash amount or held cards

#### Scenario: Another phone's private events
- **WHEN** one player's cash changes
- **THEN** no other player's phone animates or displays that change

### Requirement: Winner celebration
When the game ends, the board SHALL celebrate the winner: bunting, fireworks and confetti, and the crowned winner's vehicle leading every vehicle one lap of the squares in play order. A plate naming the winner and a pill with the reason SHALL appear early and stay above the moving vehicles. The vehicles SHALL then park and honk, and podium cards with drawn medals and the final standings SHALL follow, all within 15 seconds.

#### Scenario: Last one standing
- **WHEN** a bankruptcy leaves Mark as the only player
- **THEN** the board shows the celebration with "Mark wins!" and "Last one standing", Mark's vehicle leads the parade wearing the crown, and the podium shows Mark 1st

#### Scenario: Time limit
- **WHEN** the game ends at the time limit and Ana has the highest net worth
- **THEN** the reason pill says "Richest when time ran out" and the podium shows each remaining player's net worth

#### Scenario: Tie
- **WHEN** two players share the win
- **THEN** the plate says "It's a tie!", names both, and both vehicles wear crowns

#### Scenario: Board opened after the game ended
- **WHEN** the board is refreshed, or reconnects more than 90 seconds after the end
- **THEN** it shows the plate and the results at once with no parade and no confetti

#### Scenario: Connection lost at the end
- **WHEN** the board's connection is gone for a few seconds when the game ends
- **THEN** the celebration plays once it is back

#### Scenario: Two players
- **WHEN** a two-player game ends
- **THEN** the podium shows 1st and 2nd and no empty 3rd place

### Requirement: Bankruptcy exit
When a player goes bankrupt, the board SHALL show a strip naming them as out and the reason, then show their vehicle breaking down and being towed away by a drawn tow truck. Each property they owned SHALL flip its owner badge to the creditor, with a "+1" pop naming the creditor, and the strip SHALL add where the properties went. Their placard SHALL turn grey, show a BANKRUPT stamp and move to the bottom of the list.

#### Scenario: Bankrupt to another player
- **WHEN** Ben goes bankrupt owing Mark 1,200 in rent and owns 3 properties
- **THEN** the board says "BEN IS OUT", "Couldn't pay ₱1,200 rent to Mark", tows Ben's vehicle away, flips the 3 badges to Mark and adds "Ben's 3 properties go to Mark"

#### Scenario: Bankrupt to the bank
- **WHEN** a player goes bankrupt owing the bank
- **THEN** their badges disappear from their squares and the strip says the properties go back to the bank

#### Scenario: Bankrupt with nothing owned
- **WHEN** a player who owns no property goes bankrupt
- **THEN** the strip says they had no properties and no badge flips

#### Scenario: Bankruptcy that ends the game
- **WHEN** a bankruptcy leaves one player
- **THEN** the board may shorten the bankruptcy exit but always shows that the player went out before the winner celebration starts

### Requirement: Trade animation
When a trade completes, the board SHALL show a "KASUNDUAN!" plate and the two traders' vehicles, move each property and release card to its new owner and its square, and flip its owner badge. Cash in the deal SHALL show as a drawn banknote with no amount. A summary line SHALL say what each side gave, with "+ cash" when cash was included, and explain any 10 percent mortgage fee. It SHALL finish within 5 seconds.

#### Scenario: Properties and cash
- **WHEN** Ana gives Pasay and 500 to Mark for MRT-3 Ayala
- **THEN** the Pasay card and a banknote with no amount move to Mark, the MRT-3 Ayala card moves to Ana, both badges flip, and the summary says "Ana gave Pasay + cash · Mark gave MRT-3 Ayala"

#### Scenario: Mortgaged property fee explained
- **WHEN** the trade includes a mortgaged property
- **THEN** the board says who paid the bank the fee, how much, and that it is because the property is mortgaged

#### Scenario: Trade amount never shown
- **WHEN** any trade with cash completes
- **THEN** no amount of the trade's cash appears on the board at any moment

### Requirement: Idle motion and nudge
While the current player has an action to take, the board SHALL mark their vehicle with a pulsing ring and a small engine idle, and their placard SHALL glow and say what they are deciding. After 20 seconds without an action, the board SHALL show a nudge naming them and the action due. The nudge SHALL disappear as soon as they act. Idle motion SHALL NOT change the turn timer.

#### Scenario: Deciding to buy
- **WHEN** Mark has landed on unowned Kuryente Co-op and has not decided
- **THEN** his placard says "Mark is deciding whether to buy Kuryente Co-op", and after 20 seconds the board shows "Mark, it's still your turn: buy or skip Kuryente Co-op on your phone"

#### Scenario: Player acts
- **WHEN** the nudge is showing and the player buys or skips
- **THEN** the nudge disappears and the ring moves on with the turn

#### Scenario: Game paused
- **WHEN** the host pauses the game
- **THEN** no idle motion plays, no nudge appears, and the 20 seconds start again after resuming

#### Scenario: Player offline
- **WHEN** the current player's phone is offline
- **THEN** the ring and placard still show, and the nudge says the player is offline instead of telling them to tap

### Requirement: Light to draw
An effect that repeats for as long as a player is thinking SHALL be drawn without repainting cards, squares or vehicles on every frame. Making an effect lighter SHALL NOT change its approved look.

#### Scenario: Waiting for a player
- **WHEN** a player takes their time on their turn at Full motion
- **THEN** their card still glows and their vehicle still idles as approved, using at most half the processor work of the board before this change on the same machine

#### Scenario: A heavy effect is added later
- **WHEN** someone adds an endless effect that repaints on every frame
- **THEN** an automatic check fails and names it

### Requirement: Trimmed extras on a slow screen
Before a slow board switches to Simple it SHALL first stay on Full with small extras reduced: fewer confetti and sparks, no exhaust puffs, no flag sway, a steady glow, a still turn ring and no idle shake. Main animations SHALL still play. Trimming SHALL start when frames typically take over 25 ms; Simple SHALL need over 40 ms.

#### Scenario: First sign of a slow screen
- **WHEN** the board's frames typically take 30 ms for three checks in a row on Full
- **THEN** the extras are trimmed, every main animation still plays, and Settings still says Full

#### Scenario: Very slow after trimming
- **WHEN** the trimmed board's frames typically take 45 ms for three checks in a row
- **THEN** it switches to Simple and says this screen was struggling, as before

#### Scenario: A fast screen
- **WHEN** frames typically take 17 ms
- **THEN** nothing is trimmed and every extra plays

#### Scenario: Celebration on a trimmed board
- **WHEN** the game ends while extras are trimmed
- **THEN** the sign, parade, confetti and podium all appear, with fewer confetti pieces and sparks

#### Scenario: One hiccup
- **WHEN** a single long pause interrupts otherwise smooth motion
- **THEN** nothing is trimmed and the motion does not change

#### Scenario: Screen asleep or just loaded
- **WHEN** frames are missed because the board was hidden, asleep, paused or still loading
- **THEN** they are not counted as slowness

#### Scenario: Full chosen by hand
- **WHEN** someone chose Full in Settings and the board is a little slow
- **THEN** nothing is trimmed until the board is reloaded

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

### Requirement: Trades between turns
The board SHALL show trades agreed by waiting players after the current turn ends and before the next turn's sign, each with the trade scene and the words "Between turns". With more than three, the first two SHALL have their own scene and the rest SHALL share one list. The next player SHALL NOT be able to roll before the scenes are over, and their turn clock SHALL start after them. During the turn the board SHALL NOT announce that a trade was agreed.

#### Scenario: One trade agreed
- **WHEN** Ben and Dan agreed a trade during Ana's turn and Ana ends the turn
- **THEN** the board shows the trade scene with what each gave, and then Ben's turn sign

#### Scenario: Five trades agreed
- **WHEN** five trades happen after one turn
- **THEN** two scenes play and one list shows the other three

#### Scenario: Nine trades agreed
- **WHEN** nine trades happen after one turn
- **THEN** two scenes play, the list shows five more, and its last line says there are 2 more in the history

#### Scenario: Trade that could not go through
- **WHEN** an agreed trade fails as the turn ends
- **THEN** the board shows no scene for it and nothing about why

#### Scenario: Motion off
- **WHEN** motion is off
- **THEN** the sign with what each gave shows without movement, for as long as a scene

#### Scenario: No board connected
- **WHEN** no board is connected as the turn ends
- **THEN** the trade happens, every phone says who traded what, and the game goes on

### Requirement: The trade scene leaves the board readable
While a trade shows, the vehicles on the board SHALL stay fully visible in front of the dark middle, and each place SHALL show one owner badge at a time.

#### Scenario: Vehicle beside the middle
- **WHEN** a trade shows and Ben's vehicle stands on Sampaloc
- **THEN** the whole vehicle is visible on its place

#### Scenario: Owner changes
- **WHEN** Malate goes from Dan to Ben
- **THEN** Dan's badge turns into Ben's in the same spot, and Malate never shows two badges

#### Scenario: Bankruptcy
- **WHEN** a bankrupt player's places go to another player
- **THEN** each badge turns in its own spot in the same way

### Requirement: Simple motion
Simple SHALL play short motion that ends by itself: dice roll, the vehicle drives along the squares in one go within 1.2 seconds, signs, cards and badges pop up, five coins fly for a public payment, and the winner's sign and final places move in with one fall of confetti. It SHALL keep strips, plates, badge flips, placard changes and the nudge. It SHALL NOT play the parade, fireworks, tow truck, smoke, flying trade cards or flags.

#### Scenario: A turn at Simple
- **WHEN** motion is Simple and a player rolls 7 and lands on another player's place
- **THEN** the dice roll, the vehicle drives past each of the squares in between and round the corner in one go, five coins fly from the payer to the owner, and the whole turn has finished within 4 seconds

#### Scenario: Sent to Presinto at Simple
- **WHEN** motion is Simple and a player is sent to Presinto
- **THEN** the vehicle goes straight there and passes no squares

#### Scenario: Phone at Simple
- **WHEN** motion is Simple and a vehicle is still driving
- **THEN** the player's phone does not yet show where it lands

#### Scenario: Winner at Simple
- **WHEN** motion is Simple and the game ends
- **THEN** the plate, reason and results move in and confetti falls, with no parade and no fireworks, and it is over within 7 seconds

### Requirement: Plans between turns
When plans happen as a turn ends, the board SHALL show one sign with the words "Between turns" and "MGA NAGANAP!" (Taglish for "what happened") and one line for each player saying what they built, sold, mortgaged or lifted, after any trades between turns and before the next turn's sign. The sign SHALL NOT show cash. The next player SHALL NOT be able to roll before it is over, and their turn clock SHALL start after it. Phones SHALL say that players built, sold or mortgaged while they waited.

#### Scenario: Two players planned
- **WHEN** Ben built three houses in Sky and mortgaged LRT-2 Recto, and Carla sold a house
- **THEN** the sign has one line for Ben with both and one for Carla, and the houses and mortgage appear on the board

#### Scenario: Seven players planned
- **WHEN** seven players' plans happen at once
- **THEN** all seven lines fit on the board, also on a 960x540 TV, and the sign stays a little longer

#### Scenario: Trades too
- **WHEN** agreed trades and plans happen after the same turn
- **THEN** the trades show first, then the sign

#### Scenario: Nothing happened
- **WHEN** nobody planned, or every plan was skipped
- **THEN** no sign shows and the next turn starts at once

#### Scenario: Motion off
- **WHEN** motion is Off
- **THEN** the sign shows without movement for the same time

### Requirement: Light rent coins
The coins that fly when money moves between players SHALL look as approved, and SHALL NOT repaint the payer's or the owner's card on every frame while they fly.

#### Scenario: Paying rent
- **WHEN** Ana pays Ben rent at Full motion
- **THEN** the coins, Ben's glow and Ana's flash look as before, and the cards are not repainted during the flight

#### Scenario: Heavy effect added later
- **WHEN** someone changes the coins to animate a card's shadow or colour
- **THEN** an automatic check fails and names it
