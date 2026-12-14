## Context

Effects live in `apps/web/src/sound/sfx.ts` and are generated with Web Audio. The room's sound setting is stored in the room's `meta` table outside the game state and sent as `{t:"sound"}`; only the board and the host may change it.

## Decisions

- **Music engine:** `sound/music.ts` schedules an original 8-bar loop (C–G–Am–F, 112 bpm) with a look-ahead timer: plucked chord strums, a bass line, a melody on a soft triangle and a shaker. All voices go through one music gain (about a third of the effects' level) so the music can fade in and out. One shared instance per page, so it keeps playing when the start page turns into the board.
- **Settings:** two more meta keys, `music` ("1"/"0", default on) and `playlist` (id or empty). One client message `{t:"music", on?: boolean, playlist?: string | null}`. The board and the host may change `on`; only the host may change `playlist`. The server sends `{t:"music", on, playlist}` to the board and seats on connect and on change; a repeat of the same value notifies nobody.
- **Playlist ids:** the phone extracts `list=` from youtube.com, music.youtube.com or youtu.be links, or takes a bare id; ids match `^[A-Za-z0-9_-]{10,64}$`. The server validates the same pattern with zod.
- **YouTube player:** the board loads YouTube's IFrame API only when a playlist is set and music is on, and plays from `youtube-nocookie.com` at a low volume, shuffled and looping, in a "Now playing" mini player in the sidebar under the history and rejoin code: song title, artist, Pause and Next song, beside the 200×200 video YouTube requires to stay visible. The game's own tune shows as "Jeepney Joyride" in the same place. Board settings fold into one Settings menu, and 5 to 8 players get compact two-column placards. On a player error it shows "This playlist can't play here" and the built-in music resumes.
- **Start page:** before a room exists, music is a local preference (on by default) with a Music button; the first tap anywhere starts it.

## Risks

YouTube's API can change; the player is isolated in one component and its failure only falls back to the built-in music.
