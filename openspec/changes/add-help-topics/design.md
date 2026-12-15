# Design

## Context

Options is `apps/web/src/phone/Session.tsx`. The tutorial script, the recordings with their `manifest.json`, and the `Narrator` that plays them come with PR 21. The owner approved the look on 2026-12-15 and asked for an exact copy.

## Goals / Non-Goals

**Goals:** the approved screens, exactly; text that cannot disagree with the rules; no load on the server.

**Non-Goals:** a general help system, search, or help for the board screen.

## Decisions

### The approved pictures are the specification of the look

`approved-design/` holds one picture for each screen and `mock.html`, the page they were made from, with its styles. The build takes sizes, colours, spacing, order and Taglish wording from there. Before the owner sees it, every built page is photographed at the same size and compared with its picture side by side. Two things differ on purpose:

- For the host, the button sits above Host controls, which the picture of a guest's phone does not show.
- Amounts are filled in from the game's content, so they can change when the content does.

### Topics are data, drawn by one page

`apps/web/src/help/topics.ts` lists the topics. Each has an id, its Taglish and English text, its blocks (steps, amount table, dice example, yellow note) and the ids of its recordings. `HelpPage.tsx` draws any topic. Amounts are functions of the engine's content (`transitRent`, `utilityMultiplier`, `releaseFee`, the Sampaloc square), never typed numbers.

### Opening help is local to the phone

`Session` keeps which topic is open. Nothing is sent. Back goes from a topic to the list, then to Options. Changing tab closes help. The language is kept in `localStorage`, which wins once a player chooses. Until then help follows the language the host picked for the tutorial, or Taglish if nobody picked one. The room remembers whether a host really picked (`langChosen`), because its default is English.

### English wording

The English pages have the same blocks in the same order:

| Topic | Opening line | Yellow note |
| --- | --- | --- |
| Doubles | Doubles means both dice show the same number. | In Presinto, doubles only get you out. They do not give you another roll. |
| Presinto | You go to Presinto when you land on Huli Ka!, roll three doubles in a row, or a card sends you. | Miss doubles on your third try, and you have to pay ₱500. |
| Full colour and houses | A colour is complete when you own every place in it. Its rent doubles, and you can build. | Only a place without houses gets double rent. |
| Stations and utilities | You cannot build here. Rent grows as you own more of them. | (none) |
| Short on rent | You are not bankrupt right away. You can raise the money first. | If your turn runs out of time, the game sells and mortgages for you. If it is still not enough, you are bankrupt and what is left goes to the player you owe. |
| Mortgage | Need cash? Mortgage a place to the bank. It is still yours, but it earns no rent. | Whoever receives a mortgaged place in a trade pays the bank 10%. It stays mortgaged. |
| The bank | The bank is not a player. The game runs it. | The bank does not lend money. If you are short, sell houses, mortgage or trade. |
| Trade | You can trade places, cash and release cards. | Cash is secret. The board only says that cash was included, not how much. |
| When time runs out | When the clock reaches zero, the current turn is finished. Then everyone's wealth is counted. | No time limit? The game goes on until one player is left. |

### Listen

Listen plays the topic's recordings one after the other with the tutorial's `Narrator`, on the phone, after the player's tap (which phones require before any sound). While playing, the button reads Stop. It is shown only if the manifest has every recording of that topic in the chosen language; the list of recorded lines is built into the app, so there is no extra request.

The new line, `help-bank`:

- Taglish: "Sa bangko galing ang pera pag dumaan ka sa Kilometer Zero, nagbenta ng bahay, o nagsangla. Sa bangko ka rin magbabayad pag bumili ka, o pag may fee at multa. Pero hindi ito nagpapautang!"
- English: "The bank pays you when you pass Kilometer Zero, sell a house, or mortgage a place. You pay the bank when you buy, and for fees and fines. But it never lends money."

## How each risk is handled

- **Help and rules disagree:** amounts from content; tests run each example through the rules engine.
- **Turn starts while reading:** existing buzz, pulse and clock, plus the app's usual banner with a button to Hand.
- **Recording missing or failing:** no button, or a plain message; the text never depends on sound.
- **Sound overlap:** only on tap, stopped on Back, on a tab change, and when the page is hidden.
- **Offline:** the text is in the app bundle.
- **Misuse, permissions, privacy:** no message type is added, and the help page is not given the player's private state.
- **Small phones:** a browser test at 320 pixels.

## Risks / Trade-offs

- The recordings say the same rule in the tutorial's words, not the page's exact words. Accepted, because it needs no new credits.
- The text adds a few kilobytes to the app, inside the current size limit.
