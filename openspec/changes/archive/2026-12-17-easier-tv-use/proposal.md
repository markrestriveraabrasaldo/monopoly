# Proposal

## Why

The owner played on a 2024 LG TV and could not leave the QR page, could not use the arrow buttons of the remote, saw the TV's screen saver during play, and had to type a 44-character address with the remote.

## What changes

- **Cancel from the QR page:** a "Back to start page" button at the top left, with Music moved next to Full screen. With nobody seated it goes straight back. With players seated it asks first, then closes the room and tells every phone.
- **Remote:** everything a person can press on a board screen can be reached with the arrow buttons and pressed with OK: start page, tour, QR page, questions, game, Settings, Screen check, music player and winner screen. Back closes what is open. A strong yellow ring shows where you are.
- **Keep the TV awake:** on a television the board plays a small silent video behind the page while a room is open, which held back the screen saver of the owner's LG TV. The host's YouTube video does the same, so the silent one stops while it plays. It rests after 20 minutes in which nobody did anything.
- **YouTube music:** the song in the host's link plays first, the music goes on after a spoken tip, and the player's buttons fit on a small phone.
- **Phones in step with the TV:** after a roll, phones, the TV's history and its voice tips wait until the token has arrived. On tablets the "It's your turn!" sign no longer sits on the Roll dice button.
- **What happened, on every phone:** small pop-ups and a short list for rent, cards, taxes and everything else, for players who are not looking at the TV. Player cards on the TV no longer spill over when the table is full and a song plays.
- **Less typing:** a short address opens the game's start page. On TVs the first of the three start page cards says to save the page, so it is typed once. A web page about the game, for people who search for it, is left for later.
- **Lighter on a TV:** the start page shows its title and street at once and fetches the game in parts, and the winner celebration looks the same with about half the work.
- **Notices stay out of the way:** a message at the top of the board, such as the one about simple motion, pushed Settings off the bottom of the screen. It now lies over the flags.

The overlapping start page buttons and the cut tutorial voice are plain bugs, fixed in their own pull request.

## An app instead?

Not in this change. An LG app could open the game from an icon with no typing, but:

- A public app needs an LG seller account and LG's review, for LG TVs only.
- An app installed in Developer Mode is free, but LG removes it when the Developer Mode time runs out, so someone has to keep extending it.
- LG documents no way for an app to turn the screen saver off either. It offers a 30-minute wait, on OLED TVs only.

Everything here also helps Samsung, Google TV and laptops, and an app could later open the same page.

## What can go wrong

- **Failures:** the cancel message does not arrive because the board is offline: the board stays on the QR page and says so. The silent video cannot play: the game goes on and the QR page still shows the screen saver reminder. YouTube refuses the host's song: the next one plays and both screens say why.
- **Pressed by mistake:** cancelling with players seated asks first, and "Keep waiting" is the button already chosen.
- **Two things at once:** the host presses Start game as the board cancels. The room takes whichever came first; a started game is never cancelled this way.
- **Permissions:** only the board's own screen can cancel. A phone, a guest or a forged message is refused.
- **Misuse:** the short address has one fixed target and cannot be pointed elsewhere from outside.
- **Privacy:** a cancelled room is deleted at once with its names. The short address never carries a room or a secret. The silent video comes from the game itself.
- **Sound:** the silent video has no sound track, so it changes nothing about the room's music.
- **Screen burn-in:** keeping a still picture on an OLED for hours can mark it. Keep-awake runs only while a room is open, and lets the TV rest after 20 minutes in which nobody did anything.
- **Slower TV:** a video costs some processor time. See the limits in the design.

## Out of scope

An LG Store app, changing TV settings from the page, and buying a web address.
