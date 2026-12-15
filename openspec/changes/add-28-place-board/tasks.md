# Tasks

## 0. Before starting

- [ ] 0.1 PR 21 (voice tutorial) is merged and this branch is updated from `main`

## 1. Rules engine

- [ ] 1.1 Board content: 40 squares in the agreed order, Leaf colour, Baclaran, PNR Tutuban, two new card squares, card effects pointing at the moved places; tests that each card lands on the place it names
- [ ] 1.2 Content check: 40 squares, corners every 10, set sizes, each colour on one side; tests that a wrapped colour, a wrong set size and a missing square are rejected
- [ ] 1.3 Rent for one to four stations; tests for each, and that a mortgaged station charges nothing
- [ ] 1.4 Building and double rent on a colour of two; tests including a refused build when only one of the pair is owned
- [ ] 1.5 Move saved 36-square games to the new board; tests for tokens, houses, mortgages, debts, a waiting purchase, an open trade, players who are out, and loading twice
- [ ] 1.6 Protocol version up by one

## 2. Server

- [ ] 2.1 Square numbers limited by the board's length; tests that 40, -1 and 1.5 are refused
- [ ] 2.2 Test that a room saved with the old board reopens and the next turn can be played

## 3. Board and phones

- [ ] 3.1 11 by 11 board geometry, with corner numbers and size read from the content; tests for all 40 squares, the corners and 8 tokens on one square
- [ ] 3.2 Ping arrows, travel and moment animations on the new board; tests for a ping on each side and corner
- [ ] 3.3 Landmark for Baclaran and station picture for PNR Tutuban; test that no square is missing art
- [ ] 3.4 Property cards for a colour of two and for four stations; tests
- [ ] 3.5 Tutorial and its example game find squares by name; test that every step points at the place it talks about
- [ ] 3.6 Show the owner samples: the real board, both new squares, a ping, and a phone's property card

## 4. Finish

- [ ] 4.1 Browser test at 1080p and 720p that every name fits its square, and a full game on the new board
- [ ] 4.2 Update `docs/CONTENT-ORIGINALITY.md` and check the board against it
- [ ] 4.3 `pnpm check` and `pnpm e2e` pass
