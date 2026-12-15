# Proposal

## Why

The owner tested the game with friends and found four places where players cannot see what they need to decide:

- A player who cannot afford the rent sells things without seeing how much is still missing, and the money is taken the moment there is enough.
- Nobody can tell from the board what landing on an owned property will cost.
- A phone lists property names but not what each property is worth or earns.
- A player cannot point at something on the shared screen ("which one is mine?", "I mean this property").

## What Changes

**Who it is for.** Every player on their phone, and everyone watching the board. No new roles.

### 1. Short on rent: see the gap, pay when ready
This applies only when a player lands on rent they cannot afford.

- The phone shows a "Rent to pay" panel on the Hand and Properties tabs: the rent and who it goes to, the player's cash, and "You still need ₱700". It updates after every sale, mortgage or trade.
- Each Sell building and Mortgage button says how much it brings in.
- Once there is enough, nothing is taken. The panel changes to "You have enough. After paying you keep ₱150" with a **Pay rent** button. The player may keep selling or mortgaging first.
- They still cannot roll or end their turn until the rent is paid. If the turn timer runs out, or the host skips the turn, the rent is paid for them as it is today.
- Once they hold enough they cannot declare bankruptcy, and a trade that would leave them short of the rent again does not go through.
- **Unchanged:** rent a player can afford is still paid automatically on landing. Taxes, card payments, the Presinto fee and inherited-mortgage fees are still paid automatically as soon as cash covers them.

### 2. Rent on every owned square
- An owned square on the board shows its current rent beside the owner's badge, for example "Rent ₱130". It follows the real rules: doubled for a full colour set, the amount for its houses or tower, and the number of stations owned.
- A utility's rent depends on the dice, so it shows "Dice × ₱40" or "Dice × ₱100". A mortgaged property shows "No rent". Unowned properties keep showing their price.

### 3. Property cards on every phone
- Tapping a property opens a full card: colour, picture, price, owner, every rent step with today's rent highlighted, the cost of a house or tower, what selling a building returns, and the mortgage value and cost to lift it.
- Players reach it from their own properties on the Hand and Properties tabs. (A list of every property was built and then removed at the owner's request.)

### 4. Ping
- On their own turn, a player can ping the board from their phone: **Find my token**, or **Show on board** on one of their properties' cards.
- For about 3 seconds the rest of the board dims, that square is outlined in the player's colour, and a small sign with their vehicle points at it, such as "Ben is here" or "Ben: Cubao".
- Opening a card never pings by itself, so a player can look something up in private. A player can ping once every 2 seconds.

**Out of scope:** making animations lighter for TVs (being discussed with the owner as its own change), auctions, pinging on another player's turn, and free-form pointing or chat.

## Capabilities

### New Capabilities
- `board-ping`: pointing at a token or property on the shared board from a phone.

### Modified Capabilities
- `game-end`: rent a player could not afford is paid when they choose, not automatically.
- `trading`: a player holding enough for the rent they owe cannot trade it away.
- `board-presentation`: owned squares show their current rent.
- `phone-presentation`: the "Rent to pay" panel and the property cards.

## What can go wrong

**Failures**
- *The phone disconnects while raising the rent.* The debt is saved with the game. The panel returns on reconnect, and the turn timer or the host's skip still settles it.
- *The turn timer is off and the player never presses Pay rent.* The board keeps saying who must pay, the 20-second nudge appears, and the host can skip the turn or, if the player is offline, use the existing controls.
- *A ping arrives while the board is animating or reconnecting.* It is drawn on top at the place the board currently shows, or dropped. It is never saved or replayed, and never delays the game.

**Bad input**
- A ping for a square that is not a property, or does not exist, is refused. A Pay rent action from someone who owes nothing, or does not have enough, is refused and nothing changes.

**Misuse and abuse**
- *Ping spam:* at most one every 2 seconds per player, checked by the server.
- *Stalling by not paying:* limited by the turn timer and the host's skip, as with any undecided turn.
- *Raising the rent money, then giving it to a friend:* refused, as is declaring bankruptcy while holding enough.

**Permissions**
- Only the player who owes can pay. Only the current player can ping; other phones and the board are refused by the server, not just by hidden buttons.

**User privacy**
- Cash stays secret. "You still need" and "You have enough" appear only on the owing player's phone. The board and other phones see only the rent owed, as today, and are not told when the player has enough.
- A trade refused because of the rent gives the other player the same message as any trade that can no longer go through, so it reveals nothing about cash.
- Rent on the board comes only from who owns what, which is already public. A ping carries only the player and the token or property they chose to point at.

**Edge cases**
- *Two quick taps on Pay rent* pay once.
- *Doubles:* after paying, the player rolls again if a roll is owed.
- *Selling everything is still not enough:* the panel says so and offers bankruptcy, as today.
- *Rent rises while the player is raising money* (the owner builds): the amount owed stays what it was on landing.
- *A large rent on a small square:* the text must stay readable on a TV and never spill over.
- *The game's time limit ends* while rent is owed: unchanged. The game ends under the existing rules.

## Open questions
None. Two choices were made from the owner's request and can be changed in review: taxes and other payments stay automatic, and a ping needs its own button rather than firing when a card is opened.
