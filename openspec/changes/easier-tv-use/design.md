# Design

## Context

`BoardApp.tsx` shows the lobby, game and results; `Home.tsx` and `HomeTour.tsx` the start page and its tour. Nothing handles arrow buttons. The room is a Durable Object that deletes itself after 24 idle hours. LG's 2024 TVs run a browser built on Chrome 108.

## Decisions

- **Cancelling** is a new board message, `cancelLobby`. The room checks that the sender is the board and that it is still a lobby, tells every phone `game_cancelled`, closes the connections and deletes itself with the existing clean-up. In a rematch lobby the finished game's room withdraws its invitations. The message version goes up by one.
- **Arrows** are one key listener on the board's pages, never on phones. It looks for the nearest visible button only when a key is pressed, so it costs nothing between presses. Dialogs keep the arrows inside. YouTube's own frame is skipped, and its Previous, Pause and Next are the game's buttons. Motion in Settings becomes three buttons, because a drop-down takes the arrows for itself. A browser test finds every button on every board screen by itself and fails if one cannot be reached.
- **The browser's own bar.** Measured on the owner's 2024 LG TV: after an address is typed, and after full screen ends, its browser keeps the remote and the page gets no key presses. Eleven ways for a page to take it back were tried and none worked. A pointer click does, and so does going into full screen, after about 3 seconds. So the page says what to do. An installed LG app would avoid the bar altogether.
- **Back** is Escape on a computer and code 461 on LG. It closes what is open. With nothing open the browser handles it as usual.
- **Keep awake** is a silent H.264 clip of 26 KB behind the page, on televisions only, plus the browser's screen lock where there is one. A lock is not trusted on its own on a TV, because it may be accepted and do nothing. A default YouTube list also worked on the owner's TV, but it needs an https address, stops with the music setting and can be refused by YouTube, so the clip does the job and YouTube stays the host's choice. A TV often plays one video at a time: the clip gives way to YouTube and waits 20 seconds after it goes quiet.
- **YouTube** was shuffled before its first song, so a link to one song started with another. It now starts with the song in the link and is not shuffled. A Mix link names its song only in the list's id, and the player leaves that song out, so the phone reads it from there. YouTube puts a Mix together anew each time, so only its first song is sure; a normal playlist keeps its order. A song can be refused outside YouTube; then the next one plays and both screens say so.
- **Sound on a slow TV.** The game muted a song that had not started after 2.5 seconds and then waited for a tap, because it took slowness for a browser that blocks sound. Delaying the song by 4 seconds on a laptop showed it. YouTube's player now tells when sound is blocked, and the time limit is only a fallback at 10 seconds.
- **From the QR page into the game.** Each screen has a YouTube player of its own, and a browser reloads a player that is moved. One player floating over all screens would leave no pause, but it would have to follow every layout and stay under every dialog. So the board remembers the song ids, the position and the second, and the next player goes on from there, about a second later on a laptop.
- **Volumes** are a level from 1 to 10 beside the old on/off switch, so Off keeps the level (YouTube plays on at volume 0, with its player in sight) and rooms made before this change play as loud as they did. Level 5 is the old loudness. Each step follows a curve, because equal steps in power do not sound equal. The voice recordings are already as loud as they can be without distortion, so above 5 only the effects get louder. The minus and plus buttons suit a remote; the bars suit a finger.
- **Effects over YouTube.** Measured over their loudest fifth of a second, most effects were about 7 to 12 dB below a typical song at level 5, so they play 3 times stronger (9.5 dB) while a song is heard. A soft limit bends only the loudest moments, so the top levels do not crackle. Turning the song down for every effect was not chosen: it would pump up and down during a move.
- **The board's question to the host** was one message to the host's open connection, so a sleeping phone never got it and a reload lost it. The room now keeps it until the host answers and sends it again on every connection. Every seat gets it and only the host's phone shows it, because the host can change meanwhile. A phone also checks its connection as soon as someone looks at the page again. A pop-up outside the browser would need web push: a permission on every phone, and on an iPhone the game saved to the Home Screen first. That is left out.
- **Updates to the preview site.** Cloudflare lets an open room run its old code for up to 5 minutes after a deploy, while a refreshed page is already new. That twice looked like a broken feature to the owner, so the preview site now updates open rooms at once. The live site keeps the default.
- **A tip and YouTube.** On the owner's TV the live game's tip voice stopped YouTube. That voice was a plain audio element. Since the voice fix it plays through the same sound as the effects, which did not stop YouTube. If the TV still stops it, the board starts it again after the tip.
- **Tried on the owner's 2024 LG TV:** with the screen saver set to 3 minutes it appeared at 3 minutes with nothing playing. It stayed away for 10 minutes with the silent video, and also while the live game played YouTube. In that test the clip filled the screen in sight. The game's first version, fully hidden behind the page, did not hold it back. A second test found why that may be: the TV stops the clip with an error each time it starts over when the server sends the whole file instead of the part asked for, as Cloudflare does, and the game did not start it again. A clip of 200 by 200 pixels in plain view, started again after each error, kept the screen saver away for 4.5 minutes in a normal window. The game now does the same. On the TV the owner could see that square change colour, so it was drawn at 2 percent strength. In the game itself that kept the screen saver away for 5 minutes, but the square still darkened a little now and then. At 0.6 percent even a black video changes nothing on the screen.
- **Web page:** one static page with plain HTML text, no scripts, the game's fonts and drawings and two real pictures of a game. It has a title and description for search results, a sharing picture, structured data of type VideoGame, a sitemap and a robots file. It is its own small site at the short address, such as `mte.play-alpha.workers.dev`, 26 characters instead of 44. An address of the game's own can replace it later without changing the page.

## Kept fast

Measured with `scripts/measure-board.mjs` before and after, with 4 and 8 players:

- The board's processor use goes up by at most 1 point, with the keep-awake video on.
- On a processor slowed six times, moving the ring takes under 50 ms.
- The web app grows by at most 10 KB compressed, the clip included.

A part that breaks a limit is changed or left out.

## Risks

- The LG browser may keep some arrow presses for itself. Task 1.1 also shows which buttons reach the page.
- A bookmark's place in the menu differs by TV year, so the card describes it without exact steps.
