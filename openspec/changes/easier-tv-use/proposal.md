# Proposal

## Why

The owner played on a 2024 LG TV and could not leave the QR page, could not use the arrow buttons of the remote, saw the TV's screen saver during play, and had to type a 44-character address with the remote.

## What changes

- **Cancel from the QR page:** a "Back to start page" button at the top left, with Music moved next to Full screen. With nobody seated it goes straight back. With players seated it asks first, then closes the room and tells every phone.
- **Remote:** the arrow buttons move between the buttons on every board screen, OK presses, Back closes what is open. A strong yellow ring shows where you are.
- **Keep the TV awake:** the board asks the browser to keep the screen on. LG's browser does not offer that, so there the board also plays a tiny silent video across the whole screen, behind the board. LG says its screen saver stays away only while a full-screen video plays. This is tried on the owner's TV first; if it does not work there, it is left out and the reminder stays.
- **Less typing:** a second, short address that leads to the game, and on TVs the first of the three start page cards says to save the page, so it is typed once.

The overlapping start page buttons and the cut tutorial voice are plain bugs, fixed in their own pull request.

## An app instead?

Not in this change. An LG app could open the game from an icon with no typing, but:

- A public app needs an LG seller account and LG's review, for LG TVs only.
- An app installed in Developer Mode is free, but LG removes it when the Developer Mode time runs out, so someone has to keep extending it.
- LG documents no way for an app to turn the screen saver off either. It offers a 30-minute wait, on OLED TVs only.

Everything here also helps Samsung, Google TV and laptops, and an app could later open the same page.

## What can go wrong

- **Failures:** the cancel message does not arrive because the board is offline: the board stays on the QR page and says so. The keep-awake video cannot play: the game goes on and the reminder is shown.
- **Pressed by mistake:** cancelling with players seated asks first, and "Keep waiting" is the button already chosen.
- **Two things at once:** the host presses Start game as the board cancels. The room takes whichever came first; a started game is never cancelled this way.
- **Permissions:** only the board's own screen can cancel. A phone, a guest or a forged message is refused.
- **Misuse:** the short address always leads to the same page and cannot be pointed elsewhere from outside.
- **Privacy:** a cancelled room is deleted at once with its names. The short address never carries a room or a secret.
- **Sound:** many TVs play one media element at a time. The video has no sound, and it is off while a YouTube playlist plays.
- **Screen burn-in:** keeping a still picture on an OLED for hours can mark it. Keep-awake runs only during play and in a lobby with players, and lets the TV rest after 20 minutes in which nobody did anything.
- **Slower TV:** see the limits in the design.

## Out of scope

An LG Store app, changing TV settings from the page, and buying a web address.
