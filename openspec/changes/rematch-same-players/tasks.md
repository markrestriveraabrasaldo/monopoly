# Tasks

## 1. Server and messages

- [ ] 1.1 Rematch request and invitation messages, protocol version up by one; tests that only the host can ask and only the board can invite
- [ ] 1.2 The old room stores the first invitation and sends it to its seats, also later; tests for removed, bankrupt, offline and late phones, and for a second invitation
- [ ] 1.3 A new room accepts starting settings; tests for wrong values

## 2. Phones

- [ ] 2.1 "Play again with everyone" on the host's result screen; tests for a double tap and a failure
- [ ] 2.2 The invitation on the result, going-out and closed-game screens, with both choices; tests
- [ ] 2.3 Joining in the same tab with the same name and vehicle; tests for a taken name, a taken vehicle, a full room and a started game

## 3. TV

- [ ] 3.1 Lobby with invited players and "New player? Scan"; tests with 0 to 8 invited
- [ ] 3.2 Settings, sound and playlist carry over; test

## 4. Finish

- [ ] 4.1 Help texts that mention scanning again
- [ ] 4.2 Browser test: finish a game, play again, one joins, one declines, one new player scans; no new tab opens
- [ ] 4.3 Compare with the approved samples and show the owner
- [ ] 4.4 `pnpm check` and `pnpm e2e` pass
