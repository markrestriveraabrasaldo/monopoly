# Proposal

## Why

With three players and music, the log on the owner's TV had room for one line. Checking other screens showed that small Android TVs, which give a page only 960 by 540, cut the join code and the rejoin code. In a live game the board also jumped straight to a token's last place, without showing the roll and the card that led there, and the player's phone stayed on "Rolling" until it was refreshed.

## What changes

- **Log on the TV:** with a song and three or more players, the log gets the whole space beside the song, with the rejoin code under it. Narrow and small TVs get their own arrangement.
- **QR page on small TVs:** the buttons sit beside the title, so the whole join code shows.
- **"Who goes first" on small screens:** the sign is a little smaller, so it covers no other line.
- **Slow TV:** the board plays faster when it falls behind, and no longer skips to the end.
- **Missed moves:** a board or phone that loses its connection for a short time gets the events it missed. The board plays them; the phone lists them. A board whose page was hidden plays what happened meanwhile.
- **Stuck phone:** an action without an answer for about 3 seconds makes the phone check its connection, connect again if it is dead, and send the same action again. The same action never counts twice.

## Who it is for

Everyone in the room. No new controls and no change to the rules.

## Out of scope

Simple motion, any other look, and the phones' own layout.

## What can go wrong

- **Long absence:** replaying many minutes would leave the board far behind. Only the last 90 seconds are replayed; after a longer gap the board shows the game as it is, as today.
- **Refreshed page:** it remembers nothing, so nothing is replayed, as today.
- **Same events twice:** every state carries a number, and a screen says the last one it got, so it only receives what came after.
- **Same action twice:** the server already keeps each accepted action's id and answers a repeat without applying it again.
- **Slow but living network:** a phone that still hears from the server does not drop its connection. Waits double after each try, so a slow phone does not reconnect in circles.
- **Very slow TV:** speed has a limit. When far behind, a walk becomes one move from start to end, with its dice, so the order still shows.
- **Privacy:** replayed events are the public ones every screen already gets. They hold no cash, offers or secrets.
- **Misuse:** the number a screen sends is only compared; a wrong or made-up one gives the plain current state. People without a seat or the board's link get nothing new.
- **Cost:** the recent events are saved in the row that is written for every action already, so a game uses no more of the free daily allowance of written rows.
- **Rooms open during the update:** they get the new column when they wake, and replay nothing from before it.
