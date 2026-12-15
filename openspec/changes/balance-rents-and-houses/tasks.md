# Tasks

## 0. Before starting

- [ ] 0.1 PR 31 (balance simulator) is merged and this branch is updated from `main`

## 1. Rules engine

- [ ] 1.1 New rents for Tondo and Paco; tests for one of the pair, both, 3 houses and mortgaged
- [ ] 1.2 New house costs for Sky, Chili, Gold and Navy; tests for the cost and the half given back in every colour, a build refused at ₱749 on Sky, and an amount sent by a phone being ignored
- [ ] 1.3 Protocol version up by one; test that an old page is told to refresh
- [ ] 1.4 Test that a game saved with houses reopens with them and sells at the new amount

## 2. Phones, TV, help and tutorial

- [ ] 2.1 Test that property cards and Manage show the same amounts the game charges, for every colour
- [ ] 2.2 Check every help topic and tutorial step, on screen and in both voices, for an old amount; fix any found
- [ ] 2.3 Show the owner samples: the Tondo, Quiapo and Forbes Park property cards, before and after

## 3. Finish

- [ ] 3.1 Run the simulator on the changed board and confirm every colour is between 40% and 60% with 4 players; record the result in the pull request
- [ ] 3.2 `pnpm check` and `pnpm e2e` pass
