# board-presentation Specification

## Purpose

Sets out how the shared board screen looks: the sign-style squares, their pictures, the vehicle tokens, the centre stage and the player placards, so the board reads clearly on a TV across the room and never shows what must stay private.

## Requirements

### Requirement: Sign-style squares
The board SHALL draw each of the 40 squares as a painted route sign showing its name in upright lettering. A district SHALL show its colour band, and an unowned property SHALL show its price. Text on a square SHALL NOT be rotated to follow the board's edge.

#### Scenario: District square
- **WHEN** the board shows an unowned district
- **THEN** the square shows the district's name, its set colour band and its price, all upright

#### Scenario: Longest names fit
- **WHEN** the board shows "Bonifacio Global City" and "Barangay Clearance Fee"
- **THEN** each name is fully visible inside its own square and does not overlap its neighbours

#### Scenario: Unknown square kind
- **WHEN** the board is given a square whose kind it has no drawing for
- **THEN** it still shows the square's name on a plain sign and the rest of the board is unaffected

### Requirement: Pictures match the square
Every square that is not a district SHALL show a picture of what its name says: Kilometer Zero a road marker, Presinto a police station, Luneta Rest Stop a park monument, Huli Ka! handcuffs, Tsismis speech bubbles, Suerte a clover, transit a train, Kuryente Co-op a power pole, Tubig Works a faucet, Barangay Clearance Fee a stamped paper, Traffic Fine a traffic light. Each picture SHALL have a text name for screen readers.

#### Scenario: Corner square picture
- **WHEN** the board shows the Luneta Rest Stop corner
- **THEN** it shows the park monument picture together with the square's name

#### Scenario: Picture missing for a square
- **WHEN** a non-district square has no picture defined
- **THEN** the automated content check fails and names that square

### Requirement: Vehicle tokens
The board SHALL draw each of the 8 tokens as its own vehicle in its own colour, recognisable without a label. Tokens sharing a square SHALL fan out so that each stays visible, and a detained player's token SHALL look different from one that is just visiting Presinto.

#### Scenario: Token on a square
- **WHEN** a player using the tricycle token stands on Paco
- **THEN** the tricycle drawing in that token's colour appears on Paco

#### Scenario: Eight tokens on one square
- **WHEN** 8 players stand on the same square
- **THEN** all 8 tokens are visible and each can be told apart

#### Scenario: Player out of the game
- **WHEN** a player is bankrupt or removed
- **THEN** their token is no longer drawn on the board

### Requirement: Ownership, buildings and mortgages on squares
A property's square SHALL show its owner's badge in the owner's token colour, the rent a player landing there now would pay, its houses or tower on the colour band, and a faded mortgaged look while it is mortgaged. The rent shown SHALL always equal the rent the game would charge.

#### Scenario: Owned district with houses
- **WHEN** a player owns Tondo with 2 houses
- **THEN** Tondo shows that player's badge, 2 houses and the rent for 2 houses, and no price

#### Scenario: Full colour set
- **WHEN** a player comes to own every property of a colour set with no buildings
- **THEN** each square in the set shows double its base rent

#### Scenario: Stations
- **WHEN** a player who owns one station buys a second
- **THEN** both stations show the rent for two stations

#### Scenario: Utility rent depends on the dice
- **WHEN** a player owns one utility
- **THEN** its square says the rent is the dice total times the multiplier, not a fixed amount

#### Scenario: Mortgaged property
- **WHEN** a property is mortgaged
- **THEN** its square shows the faded mortgaged look, its owner's badge and that it charges no rent

#### Scenario: Owner left the game
- **WHEN** a property's owner is no longer in the game and the property returned to the bank
- **THEN** the square shows no badge and no rent, and shows its price again

#### Scenario: Readable and contained
- **WHEN** the board is shown at 1920 by 1080 with the highest rent on the square with the longest name
- **THEN** the rent is readable at the size required for a television and stays inside its square

### Requirement: Centre stage
The middle of the board SHALL show, in large text, the game's title, whose turn it is, the last dice, the square the current player landed on (with its landmark picture when it is a district) and the most recent public event.

#### Scenario: After a landing
- **WHEN** a player lands on a district owned by someone else
- **THEN** the centre shows that district as a large sign with its landmark, its owner and the rent paid

#### Scenario: Before the first roll
- **WHEN** the game has started and nobody has rolled yet
- **THEN** the centre shows the title and whose turn it is, with no dice total and no landed square

### Requirement: Player placards without cash
The board SHALL show one placard per player with their token, nickname, how many properties they own, the sets they own in, and their status (current turn, detained, offline, out). While the game is in progress a placard SHALL NOT show, count or hint at that player's cash.

#### Scenario: Placard contents
- **WHEN** a game with 4 players is in progress
- **THEN** the board shows 4 placards, the current player's is highlighted, and none contains a cash amount

#### Scenario: Eight players
- **WHEN** a game has 8 players, each with a 16-character nickname
- **THEN** all 8 placards fit on the screen without overlapping and each nickname is readable

#### Scenario: Cash stays off the board
- **WHEN** any player's cash changes during the game
- **THEN** nothing on the board screen shows that player's balance before or after the change

#### Scenario: After the game ends
- **WHEN** the game has ended
- **THEN** placards may show each remaining player's final cash and net worth

### Requirement: Readable on a television
On a 1920 by 1080 screen the board SHALL show square names at no less than 16 pixels, all centre-stage and placard text at no less than 20 pixels, and the turn banner, dice total, landed square's name and player nicknames at no less than 32 pixels, with text contrast of at least 4.5 to 1. Hand-drawn wobble and script lettering SHALL NOT be applied to text smaller than 24 pixels.

#### Scenario: Full HD television
- **WHEN** the board is shown at 1920 by 1080
- **THEN** every square name is at least 16 pixels tall, the turn banner, dice total, landed square's name and nicknames are at least 32 pixels tall, and no other centre or placard text is under 20 pixels

#### Scenario: Smaller laptop screen
- **WHEN** the board is shown at 1280 by 720
- **THEN** the whole board, centre stage and all placards are visible without scrolling and no text overlaps

### Requirement: Art is the game's own
All drawings, lettering styles and pictures shown SHALL be made for this game. The board SHALL NOT reuse the name, layout, artwork, tokens or card look of any existing board game. The board and the phones SHALL NOT show emoji or stock icon fonts as pictures: every icon, crown, medal, coin, banknote and vehicle SHALL be a drawing made for this game in its own style (ink outline and the signboard colours).

#### Scenario: Originality check
- **WHEN** the art is reviewed against the originality checklist
- **THEN** every drawing is recorded as made for this game

#### Scenario: Borrowed artwork found
- **WHEN** a drawing or sound is found to come from another game or an unlicensed source
- **THEN** the change is not accepted until it is replaced

#### Scenario: No emoji in the app
- **WHEN** the web app's source contains an emoji or a pictograph symbol character
- **THEN** the automated check fails and names the file and line

#### Scenario: Winner's crown and medals
- **WHEN** the results are shown on the board or a phone
- **THEN** the crown and the 1st, 2nd and 3rd medals are the game's own drawings, not emoji

### Requirement: Board layout
The board SHALL be a loop of 40 squares with Kilometer Zero, Presinto, Luneta Rest Stop and Huli Ka! on its corners. It SHALL have 28 places to buy: 22 districts in 8 colours, 4 train stations and 2 utilities. All places of one colour SHALL be on the same side of the board, and each side SHALL have one train station. Maroon and Leaf SHALL have 2 places each and every other colour 3.

#### Scenario: A colour stays on one side
- **WHEN** the board is shown
- **THEN** no colour has places on two sides of the board

#### Scenario: New places are explained like the others
- **WHEN** a token stops on Baclaran or PNR Tutuban while it is unowned
- **THEN** the board shows its name, picture and price and says the player can buy it, and that player's phone offers to buy it or not

#### Scenario: A layout that breaks the rules
- **WHEN** the board content has a colour on two sides, a missing square or a colour with the wrong number of places
- **THEN** the content check fails and names the problem, so the board cannot be released

### Requirement: Release card badge
The board SHALL show a badge with the release card's logo on the card of each player who holds one, with the words "Release card", or "2 release cards" for two. With 5 to 8 players the badge SHALL show the logo, and the number when there are two. The badge SHALL fit inside the player's card at 1920 by 1080 and 1280 by 720.

#### Scenario: A player gets one
- **WHEN** Ana draws a release card
- **THEN** the badge appears on Ana's card on the TV

#### Scenario: It changes hands
- **WHEN** Ana trades the release card to Ben
- **THEN** the badge leaves Ana's card and appears on Ben's

#### Scenario: Nobody holds one
- **WHEN** no player holds a release card
- **THEN** no badge is shown

#### Scenario: A full room
- **WHEN** 8 players are in the game and one of them holds both cards
- **THEN** the badge fits beside their signs without covering their name or count

### Requirement: Start page
The start page SHALL show the game's title as on the board, what the game is, how to play in three steps and a picture of the game, and SHALL fit a television without scrolling. Movement on it SHALL stop for anyone who asked their device for reduced motion.

#### Scenario: A newcomer reads the page
- **WHEN** the start page opens
- **THEN** it says to open it on a TV, to scan to join with a phone, and to buy and trade

#### Scenario: Small screens
- **WHEN** the page opens on a laptop, a 4:3 screen or a phone
- **THEN** no button, text or picture covers another, except the phone drawn over the board's corner

### Requirement: Last champion
The start page SHALL name who won the last finished game shown in this browser, with their final worth when there was one winner. A game closed before it ended SHALL NOT change it.

#### Scenario: After a finished game
- **WHEN** a game ends with a winner and the start page opens in the same browser
- **THEN** it shows the winner's nickname and final worth

#### Scenario: A shared win
- **WHEN** two players share the win
- **THEN** both are named and no amount is shown

### Requirement: Answers in the rematch lobby
In a rematch lobby the board SHALL show each invited player's answer: in, deciding or not this time. It SHALL say who still has to answer on their phone and that only new players scan. An invitation SHALL NOT hold a seat or stop the host from starting.

#### Scenario: Different answers
- **WHEN** Ben is in, Ana has not answered and Carla said no
- **THEN** the board shows Ben as "In", Ana as "Deciding" and Carla dimmed as "Not this time", says "2 are in", asks Ana to answer on their phone, and says "New player? Scan" over the QR code

#### Scenario: Someone never answers
- **WHEN** two players are in, Ana never answers, and the host starts
- **THEN** the game starts without Ana, and Ana's phone says it has started

#### Scenario: New players fill the room
- **WHEN** eight players are in and an invited player is not
- **THEN** the board shows the eight seats, and the invited player's phone says the room is full

### Requirement: The song's box has its own room
While the host's playlist plays, the song's box, the history, the rejoin code and the player cards SHALL NOT cover each other or be cut off, on any TV or laptop page from 960 by 540 up. On a page wide enough, with one or two players the song's box SHALL take the full width, with the history and the rejoin code below it. Otherwise the history SHALL get the whole space beside the song's box and Settings, with the rejoin code under it, so that at least one whole entry can be read. The song's buttons SHALL stay in one row, and the rejoin code SHALL stay large enough to scan.

#### Scenario: Two players on a TV that counts 1280 by 720
- **WHEN** two people play with a playlist on such a TV
- **THEN** the video is wide, its name and buttons are beside it, and the history and rejoin code fill the row below

#### Scenario: Eight players
- **WHEN** eight people play with a playlist
- **THEN** every card, the song's box, the history and the rejoin code fit without covering each other

#### Scenario: Three players on a TV that counts 1280 by 720
- **WHEN** three people play with a playlist on such a TV
- **THEN** the history beside the song shows at least two entries, and the player cards are as tall as before

#### Scenario: A small Android TV
- **WHEN** the TV gives the page 960 by 540 and eight people play with a playlist
- **THEN** the cards, the song's picture and buttons, at least one whole entry, the rejoin code and Settings are all on the screen

#### Scenario: No music
- **WHEN** the music is off
- **THEN** the side looks as before

### Requirement: Text stays inside placards
Text SHALL stay inside its placard, whatever the number of players, and also while a song plays. The song's box SHALL sit beside the history so the placards keep their height. With 5 to 8 players, or when it is long, the line saying what the current player is doing SHALL be a few words without the name, such as "Buy Pasay?", so it stays large enough to read. A long name on the turn sign SHALL be written smaller instead of running over the card beside it.

#### Scenario: A full table with a song
- **WHEN** 8 players are in and the host's playlist is playing
- **THEN** the current player's name, signs and what they are doing all fit inside their placard, and no other placard is covered

### Requirement: Between turns
While nobody has rolled in a turn, the centre SHALL show up to two players who are one place away from a full colour and which place they need, under the turn banner. It SHALL name only places nobody owns, so that the board never hints at a trade.

#### Scenario: One away
- **WHEN** Ana owns Malate and Pasay and nobody owns Cubao
- **THEN** the centre says Ana needs Cubao to complete Mango

#### Scenario: Another player owns the place
- **WHEN** Ana owns Malate and Pasay and Ben owns Cubao
- **THEN** the centre does not say that Ana needs Cubao

#### Scenario: Nobody is close
- **WHEN** no player is one unowned place away
- **THEN** the centre shows the title and turn banner as today

#### Scenario: Dice roll
- **WHEN** the player rolls
- **THEN** the line gives way to the dice

#### Scenario: No cash
- **WHEN** the line is shown
- **THEN** it says nothing about who can afford the place

### Requirement: Turn clock warning
For the last 10 seconds of a turn, the turn clock SHALL turn red and grow, with a soft tick each second when sound is on.

#### Scenario: Almost out of time
- **WHEN** 10 seconds are left
- **THEN** the clock turns red and the board says whose time is running out

#### Scenario: Another roll
- **WHEN** the player earns another roll and the timer restarts
- **THEN** the warning goes away

#### Scenario: Timer off or paused
- **WHEN** the turn timer is off, or the game is paused
- **THEN** no warning shows and nothing ticks

### Requirement: Vehicles beside the name
Vehicles SHALL stand on top of the place they are on, centred in it and fully inside it, even when they cover its name while they are there.

#### Scenario: One vehicle
- **WHEN** Ben stands on Sampaloc
- **THEN** his vehicle is in the middle of Sampaloc, on top of its sign

#### Scenario: Start of the game
- **WHEN** every player stands on Kilometer Zero
- **THEN** all their vehicles are inside Kilometer Zero, and none is on Tondo or Forbes Park

#### Scenario: Full square
- **WHEN** 8 vehicles stand on one square
- **THEN** each vehicle can be told apart and all are inside that square

### Requirement: Final turn and rejoin card
The board SHALL announce the final turn with a large sign that says the richest player wins after it, and SHALL keep the rejoin card small enough to leave at least half of that row to the history, without making its code smaller.

#### Scenario: Time is up
- **WHEN** the game time limit is reached
- **THEN** the sign says this is the final turn and why

#### Scenario: Rejoining
- **WHEN** a player scans the code from where they sit
- **THEN** it works as before

#### Scenario: Last turn after doubles
- **WHEN** the player on the final turn rolls doubles
- **THEN** the sign does not appear a second time

### Requirement: Board settings for a remote
Every control in the board's settings SHALL be at least 48 pixels high at 1920 by 1080, and Motion SHALL say in one line what each choice does.

#### Scenario: Pointing with a remote
- **WHEN** someone opens Settings on the TV
- **THEN** every control can be pointed at and pressed, and none is cut off

#### Scenario: Smaller screen
- **WHEN** the board is 1280 by 720
- **THEN** all settings can be reached without covering the turn banner

### Requirement: The QR page and the first rolls fit small screens
On any wide page from 960 by 540 up, the QR page SHALL show the whole join code and its words, with or without a song and also for a rematch. The "Who goes first" sign SHALL NOT cover the lines above and below it.

#### Scenario: Joining on a small Android TV
- **WHEN** the TV gives the page 960 by 540
- **THEN** the whole code shows with "Point your phone's camera at the code" under it, and the buttons sit beside the title

#### Scenario: The first rolls with eight players
- **WHEN** eight people roll for the first turn on such a TV
- **THEN** the title above the sign and the line at the bottom can both be read

#### Scenario: Larger TVs
- **WHEN** the page is 1280 by 720 or larger
- **THEN** the QR page looks as before

### Requirement: A card and its place fit every TV
When a card is shown together with the place it led to, every word of the card, the place's name, its owner, the amount and who pays SHALL be visible, with nothing cut or covered, from 960x540 to 3840x2160.

#### Scenario: Small TV with long names
- **WHEN** a player with a 15-letter name pays another such player double rent after a card, on a 960x540 TV with 8 players
- **THEN** the card's words, the place, the owner, the amount and the yellow line all show in full

#### Scenario: Old square-shaped screen
- **WHEN** the same happens at 1024x768
- **THEN** everything shows in full

#### Scenario: No card
- **WHEN** a player lands on a place without a card
- **THEN** the sign looks as it did before

### Requirement: Clocks redraw only themselves
The turn clock and the game clock on the board SHALL count down without redrawing the board, the squares, the vehicles or the player cards.

#### Scenario: A second passes
- **WHEN** the turn clock goes from 0:45 to 0:44
- **THEN** only the clock's numbers change on the screen

#### Scenario: The last seconds
- **WHEN** the turn clock reaches the last seconds
- **THEN** it still turns red and ticks, as before

### Requirement: Time left to raise cash
When the player on turn is short of cash and the turn timer runs, the board SHALL say how long they have to raise it and for whom, for example "Ana has 0:52 to raise ₱1,120 for Ben".

#### Scenario: Timer on
- **WHEN** Ana owes Ben ₱1,120 with ₱300 and 52 seconds left
- **THEN** the board says "Ana has 0:52 to raise ₱1,120 for Ben"

#### Scenario: Timer off
- **WHEN** the turn timer is off
- **THEN** the board says "Ana must raise ₱1,120 for Ben", without a time
