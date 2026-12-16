# Design

## Context

`BoardApp.tsx` shows the lobby, game and results; `Home.tsx` and `HomeTour.tsx` the start page and its tour. Nothing handles arrow buttons. The room is a Durable Object that deletes itself after 24 idle hours. LG's 2024 TVs run a browser built on Chrome 108.

## Decisions

- **Cancelling** is a new board message, `cancelLobby`. The room checks that the sender is the board and that it is still a lobby, tells every phone `game_cancelled`, closes the connections and deletes itself with the existing clean-up. In a rematch lobby the finished game's room withdraws its invitations. The message version goes up by one.
- **Arrows** are one key listener on the page. It looks for the nearest visible button only when a key is pressed, so it costs nothing between presses. Dialogs keep the arrows inside. The embedded playlist is skipped. Motion in Settings becomes three buttons, because a drop-down takes the arrows for itself.
- **Back** is Escape on a computer and code 461 on LG. It closes what is open. With nothing open the browser handles it as usual.
- **Keep awake** first asks for the browser's screen lock and gives up waiting after two seconds, because on LG it may never answer. On an LG TV it then plays a looping silent H.264 clip of a few kilobytes, one frame a second, stretched behind the board.
- **Try it on the TV first.** LG does not say whether a covered or looping video counts. Task 1.1 is a test page the owner leaves open on the TV. The rest of keep-awake is built only if it passes.
- **Short address:** a tiny redirect on the same free account, such as `mte.play-alpha.workers.dev`, 26 characters instead of 44.

## Kept fast

Measured with `scripts/measure-board.mjs` before and after, with 4 and 8 players:

- The board's processor use goes up by at most 1 point, with the keep-awake video on.
- On a processor slowed six times, moving the ring takes under 50 ms.
- The web app grows by at most 10 KB compressed, the clip included.

A part that breaks a limit is changed or left out.

## Risks

- The LG browser may keep some arrow presses for itself. Task 1.1 also shows which buttons reach the page.
- A bookmark's place in the menu differs by TV year, so the card describes it without exact steps.
