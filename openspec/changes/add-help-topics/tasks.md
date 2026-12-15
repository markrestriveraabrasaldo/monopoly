# Tasks

## 0. Before starting

- [ ] 0.1 PR 21 (voice tutorial) is merged and this branch is updated from `main`

## 1. Topics

- [ ] 1.1 `help/topics.ts`: nine topics in the agreed order, in Taglish and English, with amounts read from the game's content; tests that every topic has both languages, known recording ids, no emoji, and no typed amount that differs from the content
- [ ] 1.2 Tests that run each example through the rules engine: doubles and three doubles, the three ways out of Presinto and the forced fee, double rent and house rents on Sampaloc, station and utility rent, mortgage, lift and transfer fee, bank payments, who may trade, net worth

## 2. Screens, copied from `approved-design/`

- [ ] 2.1 The button in Options and the topic list; tests for host and guest, and that it is absent in the lobby, when out, and after the end
- [ ] 2.2 The topic page with steps, amount table, dice and yellow note; tests for Back, and that changing tab closes help
- [ ] 2.3 Language choice saved on the phone; tests including a missing and a wrong saved value
- [ ] 2.4 The "It's your turn" line with a button to Hand; tests that it appears when the turn starts while reading, and not before
- [ ] 2.5 Test that opening help sends nothing to the server, and that the help page shows no private amount

## 3. Listen

- [ ] 3.1 Play a topic's recordings in order on the phone; tests for Stop, Back, tab change, page hidden, and a recording that fails
- [ ] 3.2 Hide Listen when a recording is missing in the chosen language; test with a manifest that lacks one
- [ ] 3.3 Add the `help-bank` line to the voice tool; record it when credits allow

## 4. Wrap-up

- [ ] 4.1 Browser test: open each topic on a 320 pixel phone during another player's turn, with the board unchanged
- [ ] 4.2 Photograph every screen and compare it side by side with its approved picture; fix every difference, then show the owner
- [ ] 4.3 `pnpm check` and `pnpm e2e` locally, with the output in the PR
