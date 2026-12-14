## ADDED Requirements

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
- **WHEN** the board is refreshed or reconnects after the game has ended
- **THEN** it shows the plate and the results at once with no parade and no confetti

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

## MODIFIED Requirements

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

### Requirement: Animation reveals nothing new
Animation SHALL be built only from the public state and public events the device already receives. It SHALL NOT cause any device to receive or display another player's cash, held cards, or trade cash amounts. The board MAY show that a trade included cash, without the amount.

#### Scenario: Board during a private trade
- **WHEN** two players complete a trade
- **THEN** the board shows that a trade happened, which properties and cards moved and whether cash was included, and nothing about the cash amount or held cards

#### Scenario: Another phone's private events
- **WHEN** one player's cash changes
- **THEN** no other player's phone animates or displays that change

### Requirement: Simple and off modes
The board SHALL offer three motion levels. Full SHALL play every effect. Simple SHALL keep signs, strips, plates, badge flips, placard changes, the turn ring and the nudge, without travel, parades, smoke, confetti or fireworks. Off, or a reduce-motion device, SHALL show changes at once or with a plain fade, always stating results in words. A board that cannot keep a smooth frame rate SHALL switch to Simple. Nothing SHALL flash over 3 times a second.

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
- **THEN** tokens do not travel square by square and nothing shakes, bounces or idles

#### Scenario: Slow screen
- **WHEN** the board's frame rate stays low during animation
- **THEN** the board switches to Simple and the game remains playable

#### Scenario: Paused game
- **WHEN** the host pauses the game
- **THEN** no animation keeps repeating while it is paused
