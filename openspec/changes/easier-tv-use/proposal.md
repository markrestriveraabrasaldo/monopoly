# Proposal

## Why

The owner played on a 2024 LG TV and could not leave the QR page, could not use the arrow buttons of the remote, saw the TV's screen saver during play, and had to type a 44-character address with the remote.

## What changes

- **Cancel from the QR page:** a "Back to start page" button at the top left, with Music moved next to Full screen. With nobody seated it goes straight back. With players seated it asks first, then closes the room and tells every phone.
- **Remote:** everything a person can press on a board screen can be reached with the arrow buttons and pressed with OK: start page, tour, QR page, questions, game, Settings, Screen check, music player and winner screen. Back closes what is open. A strong yellow ring shows where you are.
- **Keep the TV awake:** on a TV whose browser cannot keep the screen on, the board plays a default YouTube list picked by the owner, through the music player the game already has. It goes on to the next song by itself and starts over at the end. A host's own playlist takes its place. LG says only a full-screen video holds back its screen saver, and the music player is small, so this is tried on the owner's TV first. If it fails there, a silent video behind the board is tried the same way. If that fails too, the reminder stays.
- **Less typing, and a page people can find:** a short address opens a simple web page with everything about the game, written so search engines can read it, with a Play now button already chosen so one OK on the remote opens the game. On TVs the first of the three start page cards says to save the page, so it is typed once.
- **Notices stay out of the way:** a message at the top of the board, such as the one about simple motion, pushed Settings off the bottom of the screen. It now lies over the flags.

The overlapping start page buttons and the cut tutorial voice are plain bugs, fixed in their own pull request.

## An app instead?

Not in this change. An LG app could open the game from an icon with no typing, but:

- A public app needs an LG seller account and LG's review, for LG TVs only.
- An app installed in Developer Mode is free, but LG removes it when the Developer Mode time runs out, so someone has to keep extending it.
- LG documents no way for an app to turn the screen saver off either. It offers a 30-minute wait, on OLED TVs only.

Everything here also helps Samsung, Google TV and laptops, and an app could later open the same page.

## What can go wrong

- **Failures:** the cancel message does not arrive because the board is offline: the board stays on the QR page and says so. YouTube cannot play (no internet, a removed song, an ad blocker): the game's own music plays and the reminder is shown.
- **Pressed by mistake:** cancelling with players seated asks first, and "Keep waiting" is the button already chosen.
- **Two things at once:** the host presses Start game as the board cancels. The room takes whichever came first; a started game is never cancelled this way.
- **Permissions:** only the board's own screen can cancel. A phone, a guest or a forged message is refused.
- **Misuse:** the web page is fixed text with one link and cannot be pointed elsewhere from outside.
- **Privacy:** a cancelled room is deleted at once with its names. The web page has no tracking and never carries a room or a secret. Playing from YouTube tells YouTube that this TV is watching, as a host's playlist already does.
- **Sound:** YouTube may show ads between songs. Music off keeps the list playing without sound, so the TV still stays awake.
- **Screen burn-in:** keeping a still picture on an OLED for hours can mark it. Keep-awake runs only during play and in a lobby with players, and lets the TV rest after 20 minutes in which nobody did anything.
- **Slower TV:** a YouTube player costs more than the game's own music. See the limits in the design.
- **Not found by search engines:** nobody can promise a place in Google. A free `workers.dev` address may rank worse than an address of the game's own, which costs money each year and is the owner's to buy.

## Out of scope

An LG Store app, changing TV settings from the page, and buying a web address.
