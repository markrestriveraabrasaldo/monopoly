# Tasks

## 1. Measure
- [ ] 1.1 Write a local script that records processor use while waiting, during a roll, rent, trade, bankruptcy and celebration, with 4 and 8 players; record the numbers before any change

## 2. Lighter drawing
- [ ] 2.1 Redraw the placard glow as an opacity-only layer; verify side-by-side pictures match at 1080p and 720p
- [ ] 2.2 Move the vehicle outline to an inner element that never animates; verify side-by-side pictures for every vehicle, standing, travelling and being towed
- [ ] 2.3 Add a test that fails when an endless animation changes anything but opacity or transforms; verify it catches the old glow
- [ ] 2.4 Check the parade, coins, confetti and placard changes for the same problem and fix what the script shows is heavy

## 3. Judging a slow screen
- [ ] 3.1 Judge by the median over three windows in a row, skipping load, hidden and paused time; verify tests for steady slowness, one hiccup, a hidden tab and a smooth window in between
- [ ] 3.2 Add the trimmed step before Simple, and stop automatic steps after Full is chosen by hand; verify tests for each step, the celebration with fewer pieces, the notice's words and a reload

## 4. Screen check
- [ ] 4.1 Build the panel and Run test in the board's Settings; verify tests for a reduced board, a smooth board, nothing measured, a missing detail and a second press
- [ ] 4.2 Verify a test that the panel holds no name, cash, room id or secret and sends no message

## 5. Wrap-up
- [ ] 5.1 Run the measuring script again and put both sets of numbers in the PR; waiting and a roll use at most half of before
- [ ] 5.2 Run `pnpm check` and `pnpm e2e` locally and record the real output in the PR; never against the preview or live sites
- [ ] 5.3 The owner tries it on at least one TV and sends a photo of Screen check; adjust the limits if needed
