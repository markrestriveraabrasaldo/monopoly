# phone-presentation Specification

## Purpose

Sets out how the phone screen looks and responds to touch: the same sign style as the board, lively but silent feedback, and private details that stay on the player's own phone.

## Requirements

### Requirement: Matching sign style
Phone screens SHALL use the same colours and lettering as the board. Each property the player owns SHALL appear as a sign-shaped card with its name, colour band, buildings, mortgage state and, for a district, its landmark picture.

#### Scenario: Owned district card
- **WHEN** a player owns Binondo with 1 house
- **THEN** their phone shows a Binondo sign card with its colour band, landmark and 1 house

#### Scenario: Player owns nothing
- **WHEN** a player owns no properties
- **THEN** their phone shows an empty state saying so, with no blank cards

#### Scenario: Small phone
- **WHEN** the phone screen is 320 pixels wide
- **THEN** every button and card is fully visible and no text is cut off

### Requirement: Touch feedback
Every button SHALL respond visibly within 100 milliseconds of a press. A press on a button that cannot be used right now SHALL show a refusal wiggle and SHALL NOT send an action. Touch targets SHALL be at least 44 pixels in each direction.

#### Scenario: Pressing a button
- **WHEN** a player presses End turn
- **THEN** the button visibly presses in at once and the action is sent once

#### Scenario: Pressing a disabled button
- **WHEN** a player presses Build while the colour has uneven houses
- **THEN** the button wiggles and no build is sent

#### Scenario: Rapid repeated taps
- **WHEN** a player taps Buy 5 times quickly
- **THEN** one purchase is made

### Requirement: Dice reveal
When a player rolls, their phone SHALL show the Roll control shaking for about 1.2 seconds before two large drawn dice land on the rolled values, with their total. The phone's dice SHALL land with the board's. The phone SHALL NOT need anything from the board screen for this.

#### Scenario: Roll reveal
- **WHEN** a player presses Roll and the server accepts it
- **THEN** the phone shakes the control and then shows the two dice landing on the rolled values

#### Scenario: No board connected
- **WHEN** a player rolls while no board screen is open
- **THEN** the phone still reveals the dice after its own short shake

#### Scenario: Roll refused
- **WHEN** the server refuses the roll
- **THEN** the shake stops and the phone shows the reason, with no dice values

### Requirement: Private cash count
When the player's own cash changes, their phone SHALL count the balance up or down to the new amount. A phone SHALL NOT show or animate any other player's balance while the game is in progress.

#### Scenario: Paying rent
- **WHEN** a player pays 560 in rent
- **THEN** their own phone counts their balance down by 560

#### Scenario: Other players' cash
- **WHEN** another player's cash changes
- **THEN** this phone shows no balance and no count for that player

### Requirement: Turn signal
When a player's turn starts, their phone SHALL show a large "It's your turn!" sign with their vehicle for about 2.5 seconds on any tab, SHALL light the screen edge, and SHALL vibrate briefly where the device allows it. The sign SHALL NOT block taps, and on a tablet it SHALL be below the turn buttons, where the screen is free. The phone SHALL play the turn sound unless sounds are off on that phone.

#### Scenario: Turn starts
- **WHEN** it becomes a player's turn
- **THEN** their phone shows the sign and the lit edge, and vibrates once with two short buzzes

#### Scenario: Device cannot vibrate
- **WHEN** the phone does not support vibration or has it turned off
- **THEN** the visual signal still shows and no error appears

#### Scenario: Not a new turn
- **WHEN** the player rolls again after doubles, or their phone reconnects during their turn
- **THEN** the sign does not show again and the phone does not vibrate

#### Scenario: On a tablet
- **WHEN** a turn starts on a screen at least 600 wide and 700 high
- **THEN** the sign shows in the lower part of the screen and covers none of the turn buttons

### Requirement: Calm mode on phones
On a phone set to reduce motion, press feedback SHALL be a plain colour change, the dice SHALL appear without shaking, and nothing SHALL bounce or wiggle.

#### Scenario: Reduce-motion phone rolls
- **WHEN** a player on a reduce-motion phone rolls
- **THEN** the dice values appear without a shake

#### Scenario: Reduce-motion phone, disabled button
- **WHEN** that player presses a button that cannot be used
- **THEN** the button shows a refusal colour and message without wiggling, and no action is sent

### Requirement: Result screen on phones
When the game ends, every phone SHALL show a result screen with the final standings and the player's own row highlighted. The winner's phone SHALL celebrate with their crowned vehicle and show their place and net worth with a one-line explanation. Every other phone SHALL show a calmer screen naming the winner, the player's own place and why, and that the host can call everyone to a rematch without scanning.

#### Scenario: Winner's phone
- **WHEN** Mark wins as the last player standing
- **THEN** Mark's phone shows "PANALO KA! Congrats, Mark!", "You finished 1st", his net worth explained as cash plus everything he owns, and the standings with his row highlighted

#### Scenario: Another player's phone
- **WHEN** Ana finished 2nd because she was the third player to go bankrupt
- **THEN** Ana's phone shows "PANALO! Mark wins!", "You finished 2nd", that she was the third to go bankrupt, the standings with her row highlighted, and no confetti

#### Scenario: Tie
- **WHEN** two players share the highest net worth at the time limit
- **THEN** both winners' phones celebrate and say they share the win, and every other phone names both

#### Scenario: Phone reconnects after the end
- **WHEN** a phone reconnects after the game has ended
- **THEN** it shows its result screen at once without replaying the confetti

#### Scenario: Reduce-motion phone
- **WHEN** the result screen shows on a phone set to reduce motion
- **THEN** no confetti falls and nothing bounces, and all the same words and standings show

### Requirement: Going-out screen on phones
A player who goes bankrupt SHALL see on their phone that they are out of the game, why, where their properties and cash went, and that they can keep watching. They SHALL have no game actions left.

#### Scenario: Bankrupt player's phone
- **WHEN** Ben goes bankrupt owing Mark
- **THEN** Ben's phone says "Sira na! You're out of the game", that he could not pay what he owed Mark, that his 3 properties went to Mark, and that he can keep watching

#### Scenario: Out player tries to act
- **WHEN** a player who is out sends any game action
- **THEN** the action is refused and their phone still shows the going-out screen

### Requirement: Trade result on phones
When a trade completes, each trader's phone SHALL show a "KASUNDUAN!" card with what they gave and what they got, and every other phone SHALL show a short note of who traded which properties and cards, with "+ cash" when cash was included and never the amount.

#### Scenario: Trader's card
- **WHEN** Ana's trade with Mark completes
- **THEN** Ana's phone shows the card with what she gave, what she got, and any fee with its reason, and she closes it with "Got it"

#### Scenario: Non-trader's note
- **WHEN** Ana's trade with Mark completes
- **THEN** Joy's phone shows a short note naming the properties that moved and "+ cash" without an amount, and it disappears on its own

#### Scenario: Card does not block play
- **WHEN** it is a trader's turn while their trade card is still open
- **THEN** their turn actions remain available below or after closing the card, and no action is lost

### Requirement: Rent to pay panel
While a player owes rent they could not afford, their phone SHALL show the rent, who it goes to, their own cash, and either how much is still needed or what they will keep after paying, updated after every change. Only that player's phone SHALL show their cash or how close they are.

#### Scenario: Still short
- **WHEN** a player with 500 owes 1,200 rent to Mark
- **THEN** their phone says they owe Mark ₱1,200, have ₱500 and still need ₱700, and that they can sell buildings, mortgage or trade

#### Scenario: What each sale brings
- **WHEN** a player looks at their properties to raise money
- **THEN** each available sell or mortgage button says how much cash it brings in

#### Scenario: Enough raised
- **WHEN** their cash reaches 1,350
- **THEN** the phone says they have enough and will keep ₱150 after paying, and shows Pay rent

#### Scenario: Cannot raise enough
- **WHEN** nothing is left to sell or mortgage and they are still short
- **THEN** the phone says so and that they can trade or declare bankruptcy

#### Scenario: Other screens
- **WHEN** a player raising rent reaches the amount they need
- **THEN** the board and other phones still say only who owes what to whom, and receive nothing that says the player now has enough

#### Scenario: Phone reconnects
- **WHEN** the player's phone reconnects while the rent is owed
- **THEN** the panel shows the current amounts again

### Requirement: Property cards
Every player's phone SHALL let them open a full card for each property they own, from Hand and from Properties, which list only their own properties. The card shows: name, colour, picture, price, owner, every rent step with the current one marked, building cost and what selling a building returns where it applies, mortgage value, and the cost to lift a mortgage. Opening a card SHALL NOT tell anyone else.

#### Scenario: Own district
- **WHEN** a player taps one of their districts that has 2 houses
- **THEN** the card lists the rent for the land, the full set, 1 to 4 houses and the tower, with 2 houses marked as today's rent

#### Scenario: Station and utility
- **WHEN** a player opens a station or a utility they own
- **THEN** the card shows rent by the number owned, or the dice multiplier with a worked example, and says it cannot be built on

#### Scenario: Only their own
- **WHEN** a player opens Properties
- **THEN** it lists only the properties they own, and nothing about the others

#### Scenario: Mortgaged property
- **WHEN** a player opens one of their mortgaged properties
- **THEN** the card says it charges no rent until the mortgage is lifted, and what lifting costs

#### Scenario: Small phone
- **WHEN** a card is opened on a screen 320 pixels wide
- **THEN** every line can be read by scrolling and the close button stays reachable

### Requirement: Offer notice
While a player who is not on turn has trade offers to answer, their phone SHALL show a notice at the top of every tab except Trade, with the number of offers, who they are from, and a button that opens Trade. A new offer or counter-offer SHALL make the notice drop in and shake once, and SHALL vibrate the phone three short times where the device allows it. The notice SHALL NOT show what is in an offer.

#### Scenario: Offer arrives
- **WHEN** Ben sends Ana an offer while Ana is waiting and on Properties
- **THEN** the notice drops in saying Ben wants to trade with Ana, and Ana's phone vibrates

#### Scenario: Second offer arrives
- **WHEN** Carla sends another while Ben's is open
- **THEN** the number becomes 2, both are named, and the notice shakes and the phone vibrates again

#### Scenario: All answered or closed
- **WHEN** the last offer to Ana is answered, withdrawn or closed
- **THEN** the notice and the number go away

#### Scenario: Reconnecting with an old offer
- **WHEN** Ana's phone reloads while an offer is waiting
- **THEN** the notice shows without shaking or vibrating

#### Scenario: Tap while it drops in
- **WHEN** Ana taps within half a second of the notice arriving
- **THEN** no button that moved is pressed

#### Scenario: Reduce motion or no vibration
- **WHEN** the phone is set to reduce motion, or cannot vibrate
- **THEN** the notice appears without moving, and no error appears

### Requirement: Property cards match the size of the group
A property card SHALL list the rent for every number of stations a player can own, one to four, and SHALL say how many places its colour has, so a player knows what they still need for double rent and houses.

#### Scenario: Station card
- **WHEN** a player opens the card of PNR Tutuban
- **THEN** it lists the rent for 1, 2, 3 and 4 stations owned

#### Scenario: Colour of two
- **WHEN** a player opens the card of Baclaran
- **THEN** it says the rent doubles with all 2 places of the Leaf colour

#### Scenario: Building without the whole colour
- **WHEN** a player who owns Baclaran but not Pandacan looks for a way to build on it
- **THEN** the phone does not offer to build, and the server refuses the action if it is sent anyway

### Requirement: Getting a release card
When a player draws a release card or receives one from a bankrupt player, their own phone SHALL show a pop-up with the card's logo that says they got it, that it gets them out of Presinto without paying the release fee, that it works once and that it can be traded. One tap SHALL close it. It SHALL NOT pause the game or any timer. After a trade, the trade result card SHALL show the release card with its logo and what it does instead of a pop-up.

#### Scenario: Drawing it
- **WHEN** Ana draws a release card
- **THEN** Ana's phone shows the pop-up, and no other phone does

#### Scenario: Drawing another card
- **WHEN** Ana draws any other card
- **THEN** no release card pop-up appears

#### Scenario: Reloading
- **WHEN** Ana reloads the phone after drawing the card
- **THEN** the pop-up does not come back, and the card is shown on the Hand screen

#### Scenario: The timer runs out behind it
- **WHEN** the turn timer reaches zero while the pop-up is open
- **THEN** the turn finishes as usual, and Ana keeps the card

### Requirement: Release card on the Hand screen
While a player holds a release card, their Hand screen SHALL show it above the action buttons with its logo, its name and "Gets you out of Presinto free, once. You can also trade it." Holding two SHALL be shown as "2 release cards". The roll button SHALL stay visible without scrolling on a 375 by 667 screen.

#### Scenario: Holding one
- **WHEN** Ana holds a release card and it is anyone's turn
- **THEN** the card is shown near the top of Ana's Hand screen

#### Scenario: In Presinto
- **WHEN** Ana is in Presinto on their turn and holds the card
- **THEN** the card is shown and the "Use release card" button is offered

#### Scenario: Used or traded away
- **WHEN** Ana uses the card or trades it away
- **THEN** it disappears from the Hand screen

#### Scenario: Holding none
- **WHEN** Ana holds no release card
- **THEN** the Hand screen shows no release card and no "Use release card" button

### Requirement: Rematch screens fit every phone
Every rematch screen SHALL fit phones from 320 pixels wide, held upright or sideways, without scrolling sideways, with whole names and with buttons at least 44 pixels high.

#### Scenario: A small phone
- **WHEN** a rematch screen shows on a 320 by 568 phone, with names of 16 characters
- **THEN** nothing is cut off at the sides and every button can be tapped

#### Scenario: A phone held sideways
- **WHEN** the host is asked to confirm a rematch on a phone held sideways
- **THEN** the question and both buttons are visible

### Requirement: Invitation to a rematch
After a game, the host's result screen SHALL offer "Play again with everyone" and say what it does. Once a rematch starts, every invited phone SHALL say who wants it, what the player keeps, and offer "Yes, I'm in!" and "Not this time". The host's phone SHALL list every player's answer.

#### Scenario: Deciding
- **WHEN** Mark starts a rematch
- **THEN** Ben's phone shows "REMATCH!", that Mark is asking, that nobody scans and Ben keeps their name and vehicle, and both choices

#### Scenario: Not this time
- **WHEN** Ana taps "Not this time"
- **THEN** that phone says they are sitting this one out, that the TV shows it, and that they can still join until the game starts

#### Scenario: The host waits for answers
- **WHEN** Ben is in, Ana has not answered and Carla said no
- **THEN** Mark's phone shows "In", "Deciding" and "Not this time" beside their names, says 2 players are ready, and that Mark can start now or wait for Ana

#### Scenario: Not enough players
- **WHEN** nobody but the host is in
- **THEN** the host's phone says one more player is needed and the game cannot be started

#### Scenario: A phone that was asleep
- **WHEN** a phone reconnects to the finished game after the rematch was started
- **THEN** it shows the invitation

#### Scenario: A removed player
- **WHEN** a player was removed from the finished game or left it
- **THEN** their phone gets no invitation

### Requirement: Phones in step with the board
After a roll every phone SHALL keep showing the game as it was before the roll until the token has arrived on the board, so a phone never shows first where the token lands. Meanwhile it SHALL say who rolled what and to watch the board, and the turn buttons SHALL wait and say why. Phones SHALL time this themselves with the board's own timings, for at most 5 seconds. Actions without a roll SHALL show at once. Clocks SHALL NOT wait. With motion Off nothing SHALL wait.

#### Scenario: A roll
- **WHEN** a player rolls and lands on a property for sale
- **THEN** Buy appears on their phone when the token has arrived on the board, not before

#### Scenario: Other phones
- **WHEN** another player rolls
- **THEN** this phone says what they rolled and to watch the board, and nothing about where they land until the token is there

#### Scenario: Impatient taps
- **WHEN** a player presses a turn button while their token is moving
- **THEN** nothing is sent and the phone says to wait for the token

#### Scenario: The board is off or slow
- **WHEN** no board screen is open, or it is slower than usual
- **THEN** the phone goes on by itself after the usual time

#### Scenario: Back after being away
- **WHEN** a phone reconnects or is looked at again while a token is moving
- **THEN** it shows the current game at once, without waiting for the token

### Requirement: What happened, on every phone
Everything that happens in the game SHALL show on every phone as a small pop-up above the tabs: rent, taxes, cards with their words, passing Kilometer Zero, Presinto, buying, building, mortgaging, debts, players leaving or losing connection, and turns the game finished. It SHALL wait for the token like the rest of the phone, and SHALL show nothing the board's history does not show. What happened to this player SHALL stand out and show the money with a plus or a minus.

#### Scenario: Rent
- **WHEN** a player lands on another player's property and pays rent
- **THEN** their phone says who they paid, for which property and how much, the owner's phone says who landed there and how much they got, and the others say who paid whom

#### Scenario: A card
- **WHEN** a player draws a Tsismis or Suerte card
- **THEN** every phone shows its words, and the player's own also shows the money it gave or took

#### Scenario: Nothing to pay
- **WHEN** a player lands on their own property, a mortgaged one or a free stop
- **THEN** their phone says so, and why

### Requirement: Pop-ups stay out of the way
Pop-ups SHALL take no taps, SHALL leave the turn buttons free, and SHALL leave after 6 seconds, or 9 for this player's own. The Hand screen SHALL then keep the latest four under "What happened".

#### Scenario: A lot at once
- **WHEN** more happens than fits
- **THEN** at most three pop-ups show, and what happened to this player is never pushed out by what happened to others

#### Scenario: Busy on another tab
- **WHEN** a player is on Properties, Trade or Options
- **THEN** only what happened to them pops up

#### Scenario: Just connected
- **WHEN** a phone opens or reloads the game, or was away for more than 90 seconds
- **THEN** nothing old pops up

#### Scenario: Back after a short drop
- **WHEN** a phone loses its connection for a few seconds while something happens
- **THEN** what it missed pops up once and is listed under "What happened"

### Requirement: Properties grouped by colour
The Properties page SHALL show the player's own places as drawn cards grouped by colour, stations and utilities, and SHALL say how many places of each colour the player has and how many it takes. It SHALL say houses and tower, never a level.

#### Scenario: Part of a colour
- **WHEN** Ana owns Malate and Cubao
- **THEN** the Mango group shows both cards and says Ana has 2 of 3 and needs Pasay for double rent and houses

#### Scenario: Whole colour
- **WHEN** Ben owns all of Sky
- **THEN** the group says the colour is complete, rent is doubled on places without houses, and Ben can build

#### Scenario: Nothing owned
- **WHEN** a player owns nothing
- **THEN** one line says places they buy will show here, with no empty groups

#### Scenario: Small phone
- **WHEN** the page is opened on a screen 320 pixels wide
- **THEN** no text is cut off and every button is at least 44 pixels high

### Requirement: Buttons say why they can't be used
On Properties and Trade, an action that can't be used now SHALL be greyed with a short reason beside it. The reason SHALL match what the server would refuse.

#### Scenario: Houses in the colour
- **WHEN** Ben looks at Quiapo while Sampaloc has a house
- **THEN** Mortgage is greyed and says to sell the houses in this colour first

#### Scenario: Not your turn
- **WHEN** Ben opens a card during Ana's turn
- **THEN** Build, Sell and Mortgage can be used to plan, and the card says it happens when Ana's turn ends

#### Scenario: Already planned
- **WHEN** Ben planned to mortgage a place and opens its card
- **THEN** Mortgage is greyed and says it is already planned

#### Scenario: Raising money outside the turn
- **WHEN** a player owes the bank a fee during another player's turn
- **THEN** Sell and Mortgage can be used and Build says to pay first

#### Scenario: Tapping it anyway
- **WHEN** a player taps a greyed button
- **THEN** it wiggles, or changes colour on reduce motion, and nothing is sent

### Requirement: Small moments for property actions
The phone SHALL show a short moment of at most one second when the player builds, sells a house, mortgages, lifts a mortgage or sends an offer. It SHALL NOT block taps.

#### Scenario: Building
- **WHEN** Ben builds on Santa Mesa
- **THEN** a house drops onto the Santa Mesa card and Ben's cash counts down

#### Scenario: Refused
- **WHEN** the server refuses the action
- **THEN** no moment plays and the phone says why

#### Scenario: Reduce motion
- **WHEN** the phone is set to reduce motion
- **THEN** the card changes at once without moving

### Requirement: Join page with drawn vehicles
The join page SHALL show each vehicle's drawing and name, mark the ones already taken, and say in one line what happens after joining.

#### Scenario: Choosing
- **WHEN** a player opens the join link
- **THEN** they see eight drawn vehicles and that the host starts the game when everyone is in

#### Scenario: Already taken
- **WHEN** another player holds the Jeepney
- **THEN** it is greyed with that player's name and can't be picked

#### Scenario: Taken at the last moment
- **WHEN** someone else takes the vehicle first
- **THEN** the phone says so, keeps the name filled in and asks for another vehicle

### Requirement: Lobby shows everyone's vehicle
The lobby on phones SHALL list every player with their vehicle. The host SHALL see, in this order: players, game settings, the tutorial box, Start game, music and tutorial settings.

#### Scenario: Someone joins
- **WHEN** Carla joins with the Bangka
- **THEN** her vehicle drives into the list on every phone in the lobby

#### Scenario: Start game within reach
- **WHEN** four players are in on a 390 by 844 phone
- **THEN** Start game comes before music, with the tutorial box right above it

#### Scenario: Guest
- **WHEN** a player who is not the host opens the lobby
- **THEN** they see players and settings and no control they can't use

#### Scenario: Reduce motion or reconnecting
- **WHEN** the phone is set to reduce motion, or reloads
- **THEN** every vehicle is simply there

### Requirement: Only the actions that matter now
Hand SHALL show only the actions the player can take at that moment, with the next step as the largest button in the same place. A button that has just changed SHALL ignore taps for half a second.

#### Scenario: Landed on an unowned place
- **WHEN** Ben lands on Sampaloc
- **THEN** Hand shows its card and price with Buy and Don't buy, and no Roll dice or End turn

#### Scenario: Waiting
- **WHEN** it is Ana's turn
- **THEN** Ben's Hand says it is Ana's turn, what Ana is doing and that Ben can offer Ana a trade, with no Roll dice or End turn

#### Scenario: Tap during a change
- **WHEN** Ben taps at the moment Roll dice turns into Buy
- **THEN** nothing is bought

#### Scenario: Paused
- **WHEN** the host pauses the game
- **THEN** Hand says the game is paused and shows no turn actions

### Requirement: Drawn card on the phone
When a player draws a card, their own phone SHALL show it as a drawn card with its deck, its text and what happened because of it, until they close it or the turn ends. Release cards keep their own pop-up.

#### Scenario: Fee card
- **WHEN** Ana draws a Tsismis card that costs ₱500
- **THEN** Ana's phone shows the card and that she paid ₱500

#### Scenario: Sent to Presinto
- **WHEN** the card sends Ana to Presinto
- **THEN** the card stays readable after the turn passes, until Ana closes it or 10 seconds go by

#### Scenario: Other phones
- **WHEN** Ana draws a card
- **THEN** no other phone shows the card, and the board shows it as today

#### Scenario: Reload
- **WHEN** Ana reloads after drawing
- **THEN** the card does not come back

### Requirement: Presinto on the phone
While a player is in Presinto, their Hand SHALL look different from a normal turn and SHALL show the tries used out of three and each way out they can use.

#### Scenario: Second try
- **WHEN** Ana's turn starts with one try used
- **THEN** Hand shows Presinto, one of three tries used, Roll for doubles and Pay ₱500

#### Scenario: Not enough cash
- **WHEN** Ana has less than ₱500
- **THEN** paying is greyed with the reason, and rolling is offered

#### Scenario: Getting out
- **WHEN** Ana rolls doubles
- **THEN** the phone says Ana is out of Presinto and moves by that roll, without another roll

#### Scenario: Waiting in Presinto
- **WHEN** it is another player's turn
- **THEN** Ana's phone says she is in Presinto and still collects rent

### Requirement: Money received
When a player receives rent, their own phone SHALL say who paid, how much and for which place.

#### Scenario: Rent
- **WHEN** Ana pays Ben ₱350 for Sampaloc
- **THEN** Ben's phone says Ana paid ₱350 rent for Sampaloc, and it leaves by itself

#### Scenario: Other phones
- **WHEN** Ana pays Ben rent
- **THEN** no other phone shows this notice

#### Scenario: Reconnecting
- **WHEN** Ben's phone reconnects after it showed the notice, or reloads
- **THEN** the notice does not show again

#### Scenario: Paid while away
- **WHEN** Ana pays while Ben's phone has no connection for a few seconds
- **THEN** the notice shows once when it is back

### Requirement: The phone stays awake during a game
Where the browser allows it, a phone SHALL stay awake while a game is running and its page is in view.

#### Scenario: Long wait
- **WHEN** it is not a player's turn for five minutes on the live game
- **THEN** their screen does not turn off

#### Scenario: Not possible
- **WHEN** the browser does not allow it or refuses
- **THEN** the game works as before and no error shows

#### Scenario: Game over
- **WHEN** the game ends
- **THEN** the phone may sleep again

### Requirement: Order of Options
Options SHALL show, from the top: help, pausing (host), the board's sound, music and motion (host), players (host), and last leaving the game and starting over (host). Starting over SHALL open its two choices only when tapped, and each SHALL ask before ending the game.

#### Scenario: Host
- **WHEN** the host opens Options
- **THEN** help and Pause game come first, and Start over is a single row at the bottom

#### Scenario: Guest
- **WHEN** a player who is not the host opens Options
- **THEN** they see help, who can change the board, their own settings and Leave game

#### Scenario: Pressed by mistake
- **WHEN** the host opens Start over and taps a choice
- **THEN** the phone asks first, and Keep playing changes nothing

#### Scenario: Not the host any more
- **WHEN** the host role passes to someone else while Options is open
- **THEN** the host controls disappear and a late tap is refused

### Requirement: Bankruptcy from Rent to pay
When a player owes rent and has nothing left to sell or mortgage, Rent to pay SHALL offer Declare bankruptcy, with the same question as in Options.

#### Scenario: Nothing left
- **WHEN** Carla owes ₱350, has ₱100 and nothing to sell or mortgage
- **THEN** the panel says so and offers a trade or Declare bankruptcy

#### Scenario: Something left
- **WHEN** Carla can still mortgage a place
- **THEN** the panel offers to sell or mortgage, and not bankruptcy

#### Scenario: Changing their mind
- **WHEN** Carla taps it and then Cancel
- **THEN** nothing changes

### Requirement: Quiet on the player's own turn
On the player's own turn the phone SHALL show only the number of waiting offers on the Trade tab, without a notice, sound, vibration or movement. When that turn ends, offers still waiting SHALL show as one notice.

#### Scenario: Offer arrives on the player's own turn
- **WHEN** Ben sends Ana an offer during Ana's turn
- **THEN** only the number on Ana's Trade tab changes, and nothing covers or moves the buttons Ana is using

#### Scenario: The player's turn starts with offers waiting
- **WHEN** Ana's turn starts while two offers wait
- **THEN** the notice goes away and the Trade tab shows 2

#### Scenario: The player's turn ends with offers waiting
- **WHEN** Ana's turn ends while two offers wait
- **THEN** one notice says 2 offers are waiting and who they are from, and the phone vibrates once for both

### Requirement: All words of a drawn card on small phones
The drawn card on Hand SHALL grow with its words, so that none are cut on a phone as small as 320x568.

#### Scenario: Very small phone
- **WHEN** a player draws the birthday card on a 320x568 phone
- **THEN** every word of the card and of what happened shows

#### Scenario: Short card
- **WHEN** the card has few words
- **THEN** it keeps the size it had before

### Requirement: Rent after a card is said once on Hand
When a card led to rent, Hand SHALL say so on the card and SHALL NOT also show the "You paid rent" pop-up there.

#### Scenario: On Hand
- **WHEN** Ana's card sends her to Ben's station while she looks at Hand
- **THEN** the card says what she paid, and no rent pop-up covers End turn

#### Scenario: On another tab
- **WHEN** the same happens while she looks at Properties
- **THEN** the pop-up shows there

#### Scenario: Rent without a card
- **WHEN** Ana lands on Ben's place by rolling
- **THEN** the "You paid rent" pop-up shows on Hand as before

### Requirement: The phone shows the player's plans
While a player waits, Properties SHALL list their plans with the place, the amount and a button to take each back, and SHALL say when they happen, how much cash the player will have and that only they can see it. Hand SHALL say how many things are planned. Before a house or a mortgage is planned the phone SHALL ask and say that it can be taken back.

#### Scenario: Planning
- **WHEN** Ben plans a house on Quiapo during Ana's turn
- **THEN** Ben's phone asks "Plan a house on Quiapo for ₱750?", then lists it under "When Ana's turn ends" with ₱750 less cash

#### Scenario: A plan that can't happen any more
- **WHEN** Ben's cash drops below what the plans need while Ana plays
- **THEN** the list says which plan can't happen now and why

#### Scenario: It happened
- **WHEN** the turn ends and the plans happened
- **THEN** Ben's phone says what was done and how much cash it cost or brought

#### Scenario: It was skipped
- **WHEN** a plan was skipped
- **THEN** Ben's phone says what was not done, why, and that nothing was paid, and Properties keeps saying it until the next turn ends

#### Scenario: Small phone
- **WHEN** the list is shown on a screen 320 pixels wide
- **THEN** no text is cut off and every button is at least 44 pixels high

### Requirement: The clock on Rent to pay
While the player on turn is short of cash and the turn timer runs, Rent to pay SHALL show the time left and say what it is for. In the last 10 seconds the box SHALL turn red and say what the game will do for them, for example "Then the game mortgages Malate for you and pays Ben." When selling everything would not cover the debt, it SHALL say the player will be out of the game.

#### Scenario: Extra time
- **WHEN** Ana is short with 52 seconds left
- **THEN** her phone shows 0:52 and "Extra time to raise it, because you're short of cash."

#### Scenario: Last seconds
- **WHEN** 9 seconds are left
- **THEN** the box is red and says what the game will sell or mortgage and whom it pays

#### Scenario: Not her turn
- **WHEN** Ben owes money from a card on Ana's turn
- **THEN** his phone shows no clock, and Raise it for me is still offered when it covers the debt

#### Scenario: Timer off
- **WHEN** the turn timer is off
- **THEN** no clock is shown

### Requirement: Pass the host from the lobby
The host's lobby page SHALL have the same Host card as Options during a game, saying that the host changes the game settings and starts the game. The host SHALL pick a connected player and confirm before the host buttons move.

#### Scenario: Host passes it before the start
- **WHEN** Ana, the host, picks Ben in the lobby and confirms
- **THEN** Ben becomes the host and gets the settings and Start game

#### Scenario: Not for others, not alone
- **WHEN** a player who is not the host opens the lobby, or the host is alone
- **THEN** no Host card shows

#### Scenario: Changing their mind
- **WHEN** the host picks Ben and then presses Cancel
- **THEN** nothing changes
