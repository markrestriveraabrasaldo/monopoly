## 1. Engine
- [x] 1.1 Public view: `turn.doubles`, `players[].detentionTries`, export `MAX_DETENTION_TRIES`
- [x] 1.2 `detained` event reason and `stayedDetained` try number, with tests

## 2. Phone
- [x] 2.1 `nextStep` hint function with unit tests for every turn state
- [x] 2.2 Hint line on the hand; doubles line; Presinto choices and numbered roll button

## 3. Board
- [x] 3.1 Hint line under the turn banner for doubles, Presinto and buying
- [x] 3.2 History lines say why (doubles, three doubles, missed try N of 3, how released)

## 4. Checks
- [x] 4.1 e2e: doubles and Presinto messages on phone and board; 320 px phone still fits
- [x] 4.2 test, lint, typecheck, e2e pass
