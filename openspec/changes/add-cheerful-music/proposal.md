## Why

The board has short, plain sound effects and no music. Mark wants the game to feel cheerful: music while people play, including on the start page, and brighter dice, token and money sounds. Groups who want real OPM should be able to play it, but the game must not ship or stream copyrighted recordings itself.

## What Changes

- **Built-in music:** an original, cheerful loop (strummed major chords, bass, shaker), made in the browser with the Web Audio API like the effects. No audio files, nothing to license. It plays on the board screen: the start page, the lobby and during the game, quietly under the effects.
- **Host's YouTube playlist:** the host can paste a YouTube playlist link on their phone (Host controls and the lobby). The board then plays that playlist through YouTube's official embedded player instead of the built-in music, in a small "Now playing" card. The host can remove it to go back to the built-in music. Only the host can set it.
- **Music switch:** a room music setting, on when the room is created, with a Music on/off control on the board and the host's phone, kept apart from the Sound (effects) switch. The start page has its own Music button before any room exists.
- **Cheerful effects:** every effect is redone brighter: a dice rattle that ends in a chime, bouncy token hops that climb in pitch, sparkly coins, a stamp with a happy ding, a rising build arpeggio, a card flip, a playful whistle for Huli Ka!, a jeepney beep for a new turn, a comic slide for a player going out, plus new sounds for a player joining, the game starting, and the winner.
- Phones stay silent, as today.

## Capabilities

### New Capabilities

### Modified Capabilities
- `game-sound`: adds music (built-in and the host's YouTube playlist) and a room music setting; effects become cheerful and cover joining, the start and the winner.

## Who it is for

Everyone in the room. The host controls the playlist.

## What can go wrong

- **Copyright:** the game ships only original music made in code. A playlist plays only through YouTube's own embedded player, from YouTube; the server stores only the playlist id, never audio.
- **A bad link:** anything that isn't a YouTube playlist link (or id) is refused on the phone and by the server, and the setting is unchanged.
- **A playlist that can't play:** private, deleted, region-blocked or embedding turned off. The board says so on the "Now playing" card and falls back to the built-in music.
- **Ads and video:** YouTube may show ads; the player is small and in a corner so it never covers the board. Nothing on the board depends on it.
- **Another player tries to set the playlist:** refused; only the host can. The board can turn music on or off but cannot set a playlist.
- **Autoplay blocked:** browsers block sound until someone taps. The board keeps its "tap for sound" prompt, and one tap starts both music and effects.
- **Too loud:** music plays well under the effects; Music and Sound can each be turned off from the board or the host's phone.
- **Privacy:** the playlist id is not personal data; it is kept with the room and deleted with it. YouTube's player is the privacy-enhanced (youtube-nocookie) one.

## Impact

`packages/engine` protocol (music message), `apps/server` (room music setting and playlist, validation, permissions), `apps/web` (sound module: music and new effects; board player card and Music control; host playlist field; start page Music button).
