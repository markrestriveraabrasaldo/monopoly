# Design

## Context

`BoardApp.tsx` shows the lobby, game and results; `Home.tsx` and `HomeTour.tsx` the start page and its tour. Nothing handles arrow buttons. The room is a Durable Object that deletes itself after 24 idle hours. LG's 2024 TVs run a browser built on Chrome 108.

## Decisions

- **Cancelling** is a new board message, `cancelLobby`. The room checks that the sender is the board and that it is still a lobby, tells every phone `game_cancelled`, closes the connections and deletes itself with the existing clean-up. In a rematch lobby the finished game's room withdraws its invitations. The message version goes up by one.
- **Arrows** are one key listener on the board's pages, never on phones. It looks for the nearest visible button only when a key is pressed, so it costs nothing between presses. Dialogs keep the arrows inside. YouTube's own frame is skipped, and its Previous, Pause and Next are the game's buttons. Motion in Settings becomes three buttons, because a drop-down takes the arrows for itself. A browser test finds every button on every board screen by itself and fails if one cannot be reached.
- **The browser's own bar.** Measured on the owner's 2024 LG TV: after an address is typed, and after full screen ends, its browser keeps the remote and the page gets no key presses. Eleven ways for a page to take it back were tried and none worked. A pointer click does, and so does going into full screen, after about 3 seconds. So the page says what to do. An installed LG app would avoid the bar altogether.
- **Back** is Escape on a computer and code 461 on LG. It closes what is open. With nothing open the browser handles it as usual.
- **Keep awake** first asks for the browser's screen lock and gives up waiting after two seconds, because on LG it may never answer. Only then does the existing YouTube player start with the default list, looping. A list is used because a single song's "next related video" is chosen by YouTube and can change or stop. A YouTube Mix made from one song, which the game already supports, is the other way to keep going. The fallback is a silent H.264 clip of 26 KB behind the board.
- **Try it on the TV first.** LG does not say whether a small, covered or looping video counts. Task 1.1 has two tests: the game with a song link from the host's phone, and a test page with the silent video. Each is left alone for 20 minutes. Keep-awake is built only with the one that passes.
- **Web page:** one static page with plain HTML text, no scripts, the game's fonts and drawings and two real pictures of a game. It has a title and description for search results, a sharing picture, structured data of type VideoGame, a sitemap and a robots file. It is its own small site at the short address, such as `mte.play-alpha.workers.dev`, 26 characters instead of 44. An address of the game's own can replace it later without changing the page.

## Kept fast

Measured with `scripts/measure-board.mjs` before and after, with 4 and 8 players:

- The board's processor use goes up by at most 1 point, with the keep-awake video on.
- On a processor slowed six times, moving the ring takes under 50 ms.
- The web app grows by at most 10 KB compressed, the clip included.

A part that breaks a limit is changed or left out.

## Risks

- The LG browser may keep some arrow presses for itself. Task 1.1 also shows which buttons reach the page.
- A bookmark's place in the menu differs by TV year, so the card describes it without exact steps.
