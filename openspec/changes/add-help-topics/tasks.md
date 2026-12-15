# Tasks

## 0. Before starting

- [x] 0.1 This branch contains the PR 21 (voice tutorial) work. The owner chose to build on top of it instead of waiting for the merge; PR 21 still merges first

## 1. Topics

- [x] 1.1 `help/topics.ts`: nine topics in the agreed order, in Taglish and English, with amounts read from the game's content; tests that every topic has both languages, known recording ids, no emoji, and no typed amount that differs from the content
- [x] 1.2 Tests that run each example through the rules engine: doubles and three doubles, the three ways out of Presinto and the forced fee, double rent and house rents on Sampaloc, station and utility rent, mortgage, lift and transfer fee, bank payments, who may trade, net worth

## 2. Screens, copied from `approved-design/`

- [x] 2.1 The button in Options and the topic list; tests for host and guest, and that it is absent in the lobby, when out, and after the end
- [x] 2.2 The topic page with steps, amount table, dice and yellow note; tests for Back, and that changing tab closes help
- [x] 2.3 Language choice saved on the phone; tests including a missing and a wrong saved value
- [x] 2.4 The "It's your turn" line with a button to Hand; tests that it appears when the turn starts while reading, and not before
- [x] 2.5 Test that opening help sends nothing to the server, and that the help page shows no private amount
- [x] 2.6 Ask the host for the language before the tour starts, and start help in it unless the player chose their own; tests for the question, Cancel, the host's pick, a reload and a player who switches

## 3. Listen

- [x] 3.1 Play a topic's recordings in order on the phone; tests for Stop, Back, tab change, page hidden, and a recording that fails
- [x] 3.2 Hide Listen when a recording is missing in the chosen language; test with a manifest that lacks one
- [x] 3.3 Add the `help-bank` line to the voice tool
- [x] 3.4 Record `help-bank` in both languages when credits allow

## 4. Wrap-up

- [x] 4.1 Browser test: open each topic on a 320 pixel phone during another player's turn, with the board unchanged
- [x] 4.2 Photograph every screen and compare it side by side with its approved picture; fix every difference, then show the owner
- [x] 4.3 `pnpm check` and `pnpm e2e` locally, with the output in the PR
