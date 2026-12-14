## 1. Sound

- [x] 1.1 Cheerful effects: redo every effect; add join, start and winner sounds; map them from events; tests
- [x] 1.2 Built-in music: original loop with a look-ahead scheduler, one shared instance, fade in/out; tests with a fake audio context

## 2. Settings

- [x] 2.1 Protocol and server: `music` message, meta keys `music` and `playlist`, permissions (board or host for on/off, host only for playlist), validation, sent on connect and on change; tests
- [x] 2.2 Web: room music state in `useRoom`; playlist link parsing; tests

## 3. Screens

- [x] 3.1 Board: Music control, built-in music in lobby and game, YouTube "Now playing" card with fallback on errors; tests
- [x] 3.2 Host phone: playlist field (paste, set, remove) and Music control in Host controls and the lobby; tests
- [x] 3.3 Start page: music after the first tap and a Music button; tests

## 4. Checks

- [x] 4.1 test, lint, typecheck, e2e pass; preview deploy
