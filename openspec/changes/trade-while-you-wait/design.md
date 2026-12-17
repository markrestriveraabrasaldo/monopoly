# Design

## Context

`openOffer` refuses a trade when neither player is on turn. `finishTurn` closes every offer. `executeOffer` swaps at once. The TV already plays a "KASUNDUAN!" scene for each `traded` event, and phones already have an offer notice.

## Goals / Non-Goals

**Goals:** trading moves to the time when players are free, nobody misses a trade, and the player on turn is left in peace.

**Non-Goals:** more turn time, suggested trades, or policing what is fair.

## Decisions

- **Agreed trades are state:** `agreed: TradeOffer[]`. Accepting an offer between two waiting players moves it there from `offers`. Public state gets only the two seats.
- **They happen in `finishTurn`**, in the order they were agreed, before `turnStarted` and before the end of the game is worked out. `executeOffer` does its usual checks again at that moment.
- **What is agreed is reserved.** Its places and release cards can't be mortgaged, built on, or put in another offer. Other open offers with them close with a new reason, "promised". The promised cash, and any fee for a mortgaged place, can't be bid or promised again. Cash is not locked against rent, fees and cards, because those must be paid. A player who owes money may even mortgage a promised place, which cancels the trade: debts come first.
- **If the player on turn joins a trade, it is immediate**, judged when it is accepted. An offer sent while waiting and accepted once one of the two is on turn is immediate too.
- **How long offers live:** each offer keeps the number of turns left, starting at the number of players in the game. Every ended turn takes one off, and at zero the offer closes. The phone says "Open for 3 more turns".
- **The next turn's clock** starts after the trade scenes' time, so the next player loses nothing. This isn't extra time, because they can't play during the scenes. The engine adds a fixed time for each scene, and works the same without a TV.
- **Notices:** a phone on turn shows only the number on its Trade tab. When the turn ends, offers that came in show as one notice with one vibration.
- **Alternatives left out:** swapping at once and showing it later, because the board would be wrong in between. Holding every trade until the turn ends, because the player on turn couldn't raise rent money by trading.

## What can go wrong, handled

Each item in the proposal is a scenario in the specs. A restart is covered by saving `agreed` with the game. A missing TV or phone changes nothing, because the engine does the swap.

## Migration

Saved games without `agreed` read as none, and old offers get a full round. The protocol version goes up, so open pages reload.

## Risks

- A trader may not want to wait for a long turn. Accepted: the phone says when it will happen.
- The time between turns gets longer by about 4 seconds for each trade shown.
