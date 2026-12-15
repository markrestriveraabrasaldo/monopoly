# Design

- **Storage.** `lib/lastGame.ts` keeps two small records in localStorage: the unfinished game (room id, nicknames, time) and the last champion. The board writes them on each public state. The board's key was already kept by `boardStore`; "Continue" only uses a room whose key this browser holds.
- **Clearing.** The unfinished game is forgotten when the game ends, is closed for a new one, or the server says the room does not exist.
- **Tour.** `HomeTour` holds the same tutorial state the server holds for a room and gives it to the existing `TutorialBoard`. Its buttons sit in the caption, because there is no host's phone.
- **Picture.** The board and the phone are the game's own components with the tutorial's made-up game, so they cannot fall behind. They are hidden from screen readers and cannot be pressed. The board is laid out at 1000 px and scaled, so small screens show the same picture.
