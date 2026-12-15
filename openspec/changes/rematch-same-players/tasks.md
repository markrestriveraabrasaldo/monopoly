# Tasks

## 1. Rules and server

- [x] 1.1 Rematch request, invitation and answer messages, protocol version up by one; tests that only the host can ask, during and after a game
- [x] 1.2 The old room creates the new one with the same settings and seats the host; tests for a double tap, a failure and wrong settings
- [x] 1.3 Invitations, also for phones and boards that connect later; tests for removed, bankrupt and offline players, and for phones that were not invited
- [x] 1.4 Answers in the new room: in, no, changed to yes, never answered; tests including a full room and a started game
- [x] 1.5 The host role passes on after the game too; test

## 2. Phones

- [x] 2.1 "REMATCH!" sign with the vehicles on the road, shared by every rematch screen
- [x] 2.2 "Play again" on the host's result screen, and the two choices under "Start over" with their confirmations; tests
- [x] 2.3 The invitation with both answers, and the screen after a no; tests
- [x] 2.5 Every rematch screen on phones from 320 pixels wide, upright and sideways
- [x] 2.4 The host's list of answers with Start game; tests with 1, 2 and 8 players

## 3. TV

- [x] 3.1 Lobby with each player's answer and "New player? Scan"; tests with 0 to 7 invited, full names, at 1080p and 720p
- [x] 3.2 The board follows the rematch, also after reconnecting; test

## 4. Finish

- [x] 4.1 Help texts that mention scanning again
- [x] 4.2 Browser test: finish a game, play again, one yes, one no, one silent, one new player scans, then start; no new tab opens
- [x] 4.3 Browser test: a rematch in the middle of a game
- [x] 4.4 Compare with the approved samples and show the owner
- [x] 4.5 `pnpm check` and `pnpm e2e` pass

## 5. Changes the owner asked for after trying it

- [x] 5.1 Change a name or vehicle in the rematch lobby; tests for taken, kept and too late
- [x] 5.2 "New game with same players" in the TV's settings asks the host's phone, and the same name on the phone; tests for an offline host and a phone that asks
