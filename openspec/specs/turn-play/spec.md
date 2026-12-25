# turn-play Specification

## Purpose

Defines how a turn is played: whose turn it is, dice decided by the server, moving around the board, what each kind of square does, the turn timer that finishes stalled turns, and the host's pause.

## Requirements

### Requirement: Turn order
The system SHALL fix a turn order when the game starts from an opening roll that each player makes from their phone (two server-decided dice), highest total first, never rolling for a player unless the host chooses to, and SHALL show each player's roll and place until the first roll of the game. The system SHALL allow only the player whose turn it is to roll, buy, decline, or end the turn. Players who are out of the game SHALL be skipped.

#### Scenario: Highest opening roll goes first
- **WHEN** the host starts a game and the players tap Roll on their phones and roll 2, 11 and 6
- **THEN** the player who rolled 11 goes first, then 6, then 2, and the board shows each player's dice and place while each phone says where the player's roll put them

#### Scenario: The phone shows only the dice
- **WHEN** the players are rolling for the first turn
- **THEN** each phone shows two big dice, a Roll button and one line saying what to do, and the dice shake and land on the player's roll

#### Scenario: The last roll and the turn order
- **WHEN** the last player rolls and that settles who goes first
- **THEN** their dice finish rolling and land first, then every phone shows "You go first!" or "You go 2nd" (and so on) with everyone's place and roll, and goes on to the game when the player taps "Let's play" or after 8 seconds

#### Scenario: A player who does not roll
- **WHEN** a player has not rolled, however long it has been
- **THEN** nothing is rolled for them, the board says who it is waiting for, and after 15 seconds the host's phone says who hasn't rolled and offers "Roll for them and continue" or "Start a new game"

#### Scenario: The host rolls for them
- **WHEN** the host chooses "Roll for them and continue" and confirms
- **THEN** the server rolls for everyone still waiting and the history says the host rolled for them

#### Scenario: Only the host chooses
- **WHEN** a player who is not the host waits for others to roll
- **THEN** their phone never offers to roll for others or start a new game, and the server refuses such a request from them

#### Scenario: Rolling twice
- **WHEN** a player who has already rolled this round, or who is not in a tie, sends a roll
- **THEN** the roll is refused and nothing changes

#### Scenario: Tie re-rolled
- **WHEN** two players tie on their opening roll
- **THEN** only those two roll again, and the higher re-roll takes the earlier place

#### Scenario: Tie that never breaks
- **WHEN** tied players keep tying for 5 rounds
- **THEN** they keep the order they joined in and the game starts without waiting

#### Scenario: Play passes to the next player
- **WHEN** a player ends their turn
- **THEN** the next player in turn order who is still in the game becomes the current player and every screen shows it

#### Scenario: Action out of turn
- **WHEN** a player who is not the current player sends a roll, buy, decline or end-turn action
- **THEN** the action is refused with a "not your turn" message and the game is unchanged

### Requirement: Server-decided dice
The system SHALL generate both dice values on the server when the current player requests a roll, and SHALL ignore any dice values supplied by a client. Each roll SHALL be two independent fair values from 1 to 6.

#### Scenario: Player rolls
- **WHEN** the current player taps "Roll"
- **THEN** the server picks two dice values, moves the player's token by their sum, and shows the values on the board and on that player's phone

#### Scenario: Client supplies dice values
- **WHEN** a roll request includes dice values chosen by the client
- **THEN** those values are ignored and the server's own roll is used

#### Scenario: Rolling twice
- **WHEN** the current player sends a roll after they have already rolled and are not entitled to another roll
- **THEN** the roll is refused and the token does not move

### Requirement: Doubles
The system SHALL grant the current player another roll after rolling doubles, once the effects of the square are resolved. Rolling doubles three times in one turn SHALL send the player to detention instead of moving, and end their turn.

#### Scenario: Doubles grant another roll
- **WHEN** the current player rolls doubles and resolves the square they land on
- **THEN** they may roll again before ending their turn

#### Scenario: Third doubles in a row
- **WHEN** the current player rolls doubles for the third time in the same turn
- **THEN** their token goes to detention, they collect nothing for passing the start square, and their turn ends

#### Scenario: Ending the turn while a roll is owed
- **WHEN** the current player tries to end their turn before making a roll they are required to make
- **THEN** the end-turn is refused

### Requirement: Passing the start square
The system SHALL pay the current player the start-square amount each time their token lands on or passes the start square by normal movement or by a card that says so. Being sent to detention SHALL NOT pay it.

#### Scenario: Passing start
- **WHEN** a player's move takes their token past the start square
- **THEN** their cash increases by the start-square amount and the board announces it

#### Scenario: Sent to detention across start
- **WHEN** a player is sent to detention from a square that lies before the start square
- **THEN** their cash is unchanged

### Requirement: Buying unowned property
The system SHALL offer the current player the choice to buy an unowned property they land on at its listed price, after a confirmation step. If they decline, the property SHALL be auctioned when auctions are on, and SHALL stay unowned when they are off. The phone SHALL say which of the two happens before they choose.

#### Scenario: Player buys
- **WHEN** the current player lands on an unowned property, chooses "Buy" and confirms, and has enough cash
- **THEN** the price is deducted from their cash, the property becomes theirs, and the board shows the new owner

#### Scenario: Player declines
- **WHEN** the current player declines to buy while auctions are off
- **THEN** the property stays unowned and no cash changes hands

#### Scenario: Not enough cash
- **WHEN** the current player tries to buy a property that costs more than their cash
- **THEN** the purchase is refused and the property stays unowned

#### Scenario: Buying a property you are not on
- **WHEN** a player sends a buy action for a property other than the unowned one their token is on in the current turn
- **THEN** the purchase is refused

### Requirement: Paying rent
The system SHALL charge rent automatically when the current player lands on a property owned by another player that is not mortgaged, and SHALL pay it to the owner. Rent SHALL follow the property's rent table: base rent, doubled for a complete unbuilt colour set, the listed amount per building level, the number of transit stations the owner holds (₱250 for one, ₱500 for two, ₱1,000 for three and ₱2,000 for all four), and the dice roll multiplier for utilities.

#### Scenario: Rent is paid
- **WHEN** the current player lands on another player's unmortgaged property
- **THEN** the rent is moved from the current player to the owner and the board announces the payment

#### Scenario: Mortgaged property
- **WHEN** the current player lands on another player's mortgaged property
- **THEN** no rent is charged

#### Scenario: Own property
- **WHEN** the current player lands on a property they own
- **THEN** no rent is charged

#### Scenario: Rent larger than cash
- **WHEN** the rent is more than the current player's cash
- **THEN** the player enters debt settlement for the amount owed to the owner and cannot end their turn until it is settled

#### Scenario: All four stations
- **WHEN** the current player lands on an unmortgaged station whose owner holds all four stations
- **THEN** the rent is ₱2,000, and the board says who was paid and for which station

#### Scenario: Complete colour of two
- **WHEN** the current player lands on Pandacan with no buildings and its owner also owns Baclaran
- **THEN** the base rent is doubled

#### Scenario: Only one of a pair
- **WHEN** the current player lands on Pandacan and its owner does not own Baclaran
- **THEN** the base rent is charged and not doubled

### Requirement: Tax and card squares
The system SHALL charge the listed amount when a player lands on a tax square, and SHALL draw the top card of the matching deck when a player lands on a card square and apply its effect. A drawn card SHALL go to the bottom of its deck, except a keepable release card, which stays with the player until used.

#### Scenario: Tax square
- **WHEN** the current player lands on a tax square
- **THEN** the listed amount is deducted from their cash and paid to the bank

#### Scenario: Card drawn
- **WHEN** the current player lands on a card square
- **THEN** the top card of that deck is shown on the board and its effect is applied to that player

#### Scenario: Tax larger than cash
- **WHEN** the tax is more than the current player's cash
- **THEN** the player enters debt settlement for the amount owed to the bank

#### Scenario: Client cannot choose the card
- **WHEN** a client's request names which card to draw
- **THEN** the named card is ignored and the server draws the top card

### Requirement: Detention
The system SHALL send a player to the detention square when they land on the send-to-detention square, draw a card that says so, or roll three doubles in a turn. A detained player SHALL be released by paying the release fee before rolling, using a release card, or rolling doubles; after a third failed attempt they SHALL pay the fee and move by that roll. Landing on the detention square by normal movement SHALL have no effect.

#### Scenario: Sent to detention
- **WHEN** the current player lands on the send-to-detention square
- **THEN** their token moves to the detention square, they are marked detained, and their turn ends

#### Scenario: Release by doubles
- **WHEN** a detained player rolls doubles on their turn
- **THEN** they are released, move by that roll, and do not get another roll for those doubles

#### Scenario: Failed attempt
- **WHEN** a detained player rolls without doubles on their first or second attempt
- **THEN** they stay detained and their turn ends

#### Scenario: Paying the fee without enough cash
- **WHEN** a detained player chooses to pay the release fee but has less cash than the fee
- **THEN** the payment is refused and they remain detained

#### Scenario: Using a release card you do not hold
- **WHEN** a detained player sends a use-release-card action without holding one
- **THEN** the action is refused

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

### Requirement: Host pause
The system SHALL let the host, and only the host, pause and resume a game in progress. While paused, the turn timer and the game clock SHALL stop and all game actions SHALL be refused.

#### Scenario: Host pauses
- **WHEN** the host pauses the game
- **THEN** the board shows "paused", the turn timer and game clock stop, and they continue from the same values on resume

#### Scenario: Action while paused
- **WHEN** any player sends a game action while the game is paused
- **THEN** the action is refused with a "game is paused" message

#### Scenario: Non-host cannot pause
- **WHEN** a player who is not the host sends a pause or resume
- **THEN** the request is refused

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

### Requirement: Start a new game
The system SHALL let the board, or the host from their phone, end a game in progress so everyone can start a new one, SHALL confirm first, and SHALL tell every phone who started the new game. The host SHALL choose between playing again with everyone, which invites the same players, and a new game for a different group, which everyone joins with the new QR code. The board's own button SHALL always do the latter.

#### Scenario: The host plays again with everyone in the middle of a game
- **WHEN** the host taps "New game with same players" in Host controls and confirms
- **THEN** the game ends without a winner, every other phone is invited to the next one, and the board opens the rematch lobby

#### Scenario: The host starts a new game from the phone
- **WHEN** the host taps "New game with a new QR code" in Host controls (or "Start a new game" while waiting for rolls) and confirms
- **THEN** the game ends without a winner, every phone says "<host> (host) started a new game" and to scan the new QR code, and the board opens a new game with its QR code

#### Scenario: The board starts a new game
- **WHEN** someone taps "New game with a new QR code" in the board's settings twice during a game
- **THEN** the game ends without a winner, every phone says the board started a new game, and the board shows the new game's QR code

#### Scenario: A screen left open from before an update
- **WHEN** a phone or board still running an older version of the page connects
- **THEN** the server tells it to reload, and it reloads once and rejoins its seat

#### Scenario: A player who is not the host asks for a new game
- **WHEN** a player who is not the host sends a new-game request
- **THEN** it is refused and the game carries on

### Requirement: Rent for Tondo and Paco
The system SHALL charge these rents for Tondo and for Paco: ₱60 for the land only, ₱300 with 1 house, ₱840 with 2, ₱2,280 with 3, ₱3,000 with 4 and ₱3,720 with a tower. The land rent SHALL double when one player owns both and neither has a building. The phone's property card SHALL show these same amounts.

#### Scenario: One of the pair
- **WHEN** a player lands on Tondo and its owner does not own Paco
- **THEN** they pay ₱60

#### Scenario: Both places, no houses
- **WHEN** a player lands on Paco with no buildings and its owner also owns Tondo
- **THEN** they pay ₱120

#### Scenario: With houses
- **WHEN** a player lands on Tondo with 3 houses
- **THEN** they pay ₱2,280

#### Scenario: Mortgaged
- **WHEN** a player lands on Tondo while it is mortgaged
- **THEN** they pay nothing

#### Scenario: The card and the charge agree
- **WHEN** a player opens Tondo's property card
- **THEN** every rent on it is the amount the game charges

### Requirement: The host starts a rematch
The host, and only the host, SHALL be able to start a rematch from their phone, after a game or during one. It SHALL open one new room with the host already in it and invite every other player of that game who was not removed and did not leave.

#### Scenario: After a game
- **WHEN** the host taps "Play again with everyone" on the result screen
- **THEN** the board opens the rematch lobby, the host's phone is in it as host, and every other phone is asked whether to join

#### Scenario: Changing their mind
- **WHEN** the host taps "New game with same players" during a game and then "Keep playing"
- **THEN** nothing changes and nobody is told

#### Scenario: Asked from the board
- **WHEN** someone presses "New game with same players" in the board's settings during a game
- **THEN** the board says the host must answer on their phone, the host's phone asks whether to end this game and play again, and the game goes on until the host says yes

#### Scenario: Asked from the board while the host is offline
- **WHEN** someone presses the button while the host's phone is closed, asleep or offline
- **THEN** the board says that the question is waiting on that phone, and the phone asks as soon as the host opens the game again

#### Scenario: The question gets lost
- **WHEN** someone presses the button and the room does not answer within 4 seconds
- **THEN** the board, which said at once that it is asking, says that the question did not reach the host and to press again

#### Scenario: Not answered yet
- **WHEN** the host opens another tab of the game, reloads the page or leaves the browser before answering
- **THEN** the question is still there when they look at the game again, and only their answer takes it away

#### Scenario: The host says no to the board
- **WHEN** the host answers the board's question with "Keep playing"
- **THEN** the question goes away, the game goes on and the board's settings say that the host wants to keep playing

#### Scenario: Another phone answers for the host
- **WHEN** a phone that is not the host's answers the board's question
- **THEN** the server refuses it and the question still waits

#### Scenario: The buttons after a press
- **WHEN** one of the two New game buttons in the board's settings is pressed
- **THEN** its message appears under both buttons, and the buttons and the panel keep their width

#### Scenario: Pressed twice
- **WHEN** the host's phone sends the request twice
- **THEN** only one new room is opened and each player is invited once

#### Scenario: Someone else tries
- **WHEN** a phone that is not the host's, or the board, asks for a rematch
- **THEN** it is refused, nobody is invited and the game is unchanged

#### Scenario: The TV already opened another game
- **WHEN** someone pressed New game on the board after the game ended, and the host then asks for a rematch
- **THEN** it is refused, and the phone says to scan the QR code on the board

#### Scenario: The new room cannot be created
- **WHEN** the server cannot create the new room
- **THEN** the host's phone says so and can try again, nobody is invited, and a running game carries on

#### Scenario: The host's phone is gone after the game
- **WHEN** the game has ended and the host has been disconnected for 2 minutes
- **THEN** the next connected player becomes host and their phone offers "Play again with everyone"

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

### Requirement: Cards that move money between players
A card MAY make every other player in the game pay the player who drew it, or make that player pay every other player in the game. The amount SHALL be the same for each. Players who are out SHALL neither pay nor get anything. The board and the phones SHALL say who paid and how much each.

#### Scenario: Birthday
- **WHEN** Ana draws the birthday card with Ben, Carla and Dodong in the game
- **THEN** each of them pays Ana ₱500, the board says that Ana gets ₱500 from each player, Ana's phone says she got ₱1,500 in all, and Ben's phone says it is Ana's birthday and shows ₱500 leaving

#### Scenario: Karaoke bet
- **WHEN** Ana draws the bet card with three other players in the game
- **THEN** Ana pays each of them ₱500, the board says that Ana pays ₱500 to each player, and Ben's phone shows ₱500 arriving and why

#### Scenario: A player who is out
- **WHEN** Dodong is out of the game and Ana draws the birthday card
- **THEN** only Ben and Carla pay

#### Scenario: Someone cannot pay for the birthday
- **WHEN** Ben has ₱200 when Ana draws the birthday card
- **THEN** the others pay, Ben keeps his ₱200 and owes Ana ₱500, his phone says so and what he can do, Ana's phone says that Ben still owes her, and Ana can go on with her turn

#### Scenario: The bet is more than the player has
- **WHEN** Ana has ₱1,000 when she must pay three players ₱500 each
- **THEN** nobody is paid yet, Ana owes the other players ₱1,500 and cannot end her turn, and when she has raised it each of them gets ₱500 at once

#### Scenario: A client asks for money
- **WHEN** a client's request names a card, an amount or the players who should pay
- **THEN** the names are ignored or the request is refused, and no money moves

### Requirement: Cards that charge more than normal rent
A card MAY send a player to the nearest station for double rent, or to the nearest utility for 100 times the dice they just rolled. Nothing more SHALL be charged when the place is unowned, mortgaged or their own. The board SHALL say that it is double rent or 100 times the dice.

#### Scenario: Crowded train
- **WHEN** Ana draws the crowded-train card and Ben owns the nearest station and one other
- **THEN** Ana moves there and pays Ben ₱1,000, and the board labels it Double rent

#### Scenario: Brownout
- **WHEN** Ana rolled 7 in all, draws the brownout card, and Ben owns the nearest utility
- **THEN** Ana moves there and pays Ben ₱700, and the board labels it 100 × dice

#### Scenario: Nobody owns it
- **WHEN** the nearest station or utility has no owner
- **THEN** Ana pays no rent and may buy it at its normal price

#### Scenario: Mortgaged or her own
- **WHEN** the place is mortgaged or Ana owns it
- **THEN** no rent is charged

#### Scenario: Not enough for the double rent
- **WHEN** the double rent is more than Ana's cash
- **THEN** she owes Ben the double rent and settles it like any rent

### Requirement: No turn timer while raising money
While any player who is still connected owes more than they have and is raising it, the server SHALL stop the turn timer, so nothing is sold or finished for them by time. The phone of the player who owes SHALL say "No rush: the turn clock waits while you raise the money.", and the board SHALL say the turn clock waits until it is done. The earlier rule (60 seconds more, once per turn, then the game sells for them) SHALL stay in the code behind a switch (`RULE_SWITCHES.debtStopsTurnTimer`), turned off only by its tests.

#### Scenario: Short of rent
- **WHEN** Ana lands on Quiapo with 20 seconds left and owes ₱1,120 with ₱300
- **THEN** her turn clock stays at 20 seconds however long she takes, nothing is sold for her, and her phone and the board say the clock waits

#### Scenario: Paid
- **WHEN** Ana raises the money and pays
- **THEN** the turn clock counts down again from where it stopped

#### Scenario: The player who owes leaves
- **WHEN** the player who owes disconnects
- **THEN** the clocks run as they do for anyone who leaves, so the game cannot get stuck

#### Scenario: Timer off
- **WHEN** the turn timer is off
- **THEN** nothing changes and nothing is finished by time

#### Scenario: A client asks for more
- **WHEN** a phone sends a request for extra time
- **THEN** it is refused and the clock is unchanged

### Requirement: Raise it for me
A player who owes more than they have SHALL be able to ask the game to raise it: the game SHALL sell buildings, the highest first, then mortgage places, the lowest first, until the debt is covered, and pay it. The phone SHALL show exactly what will happen before it is done. It SHALL be offered only when it covers the debt.

#### Scenario: Covered by one mortgage
- **WHEN** Ana owes Ben ₱1,120 with ₱300 and owns Malate and Cubao, and taps Raise it for me, then Do it
- **THEN** Malate is mortgaged for ₱900, Ben gets ₱1,120 and Ana has ₱80

#### Scenario: Not enough to cover it
- **WHEN** selling and mortgaging everything would still leave Ana short
- **THEN** the button is not shown, and a request is refused with "Selling everything would not cover this"

#### Scenario: Someone else asks
- **WHEN** Ben sends Raise it for me for Ana's debt
- **THEN** it is refused and nothing changes

#### Scenario: Pressed twice
- **WHEN** Ana's phone sends the request twice
- **THEN** the second is refused because nothing is owed, and nothing is sold twice

#### Scenario: Back
- **WHEN** Ana opens the preview and taps Back
- **THEN** nothing is sold and the clock keeps running
