import { PLAYLIST_ID, SONG_ID } from "@mte/engine";

const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be", "www.youtube-nocookie.com"]);

/**
 * The YouTube playlist id in what the host pasted: a playlist or video link with `list=`, or a bare id.
 * A link to one song becomes YouTube's Mix for that song, so the board keeps playing similar songs.
 * Returns null for anything else, so only ids ever leave the phone.
 */
export const playlistId = (input: string): string | null => youtubeLink(input)?.playlist ?? null;

/** The playlist, and the song to start with when the link is to a song. */
export function youtubeLink(input: string): { playlist: string; song?: string } | null {
  // Drop invisible characters some keyboards and share sheets add, and the HTML form of "&".
  const text = input
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, "")
    .trim()
    .replace(/&amp;/gi, "&");
  if (!text) return null;
  if (PLAYLIST_ID.test(text)) return { playlist: text, song: mixSong(text) };
  // Share sheets can add words around the link ("Check out this playlist: https://…"): use the link itself.
  const found = text.match(/(?:https?:\/\/)?(?:[a-z0-9-]+\.)*(?:youtube\.com|youtu\.be|youtube-nocookie\.com)\/\S*/i);
  if (found && found[0] !== text) return youtubeLink(found[0]);
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (!YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) return null;
  const list = url.searchParams.get("list") ?? text.match(/[?&]list=([A-Za-z0-9_-]{10,64})/)?.[1] ?? null;
  const song = videoId(url) ?? undefined;
  if (list && PLAYLIST_ID.test(list)) return { playlist: list, song: song ?? mixSong(list) };
  // A single song's link: play YouTube's Mix that starts from that song (its id is "RD" and the video id).
  return song ? { playlist: `RD${song}`, song } : null;
}

/**
 * The song a YouTube Mix is made from, which is in the Mix's own id. The player leaves that song out unless it is
 * asked for, and YouTube puts a Mix together anew each time, so without it every start would be another song.
 */
const mixSong = (list: string): string | undefined => list.match(/^RD(?:MM|AMVM)?([A-Za-z0-9_-]{11})$/)?.[1];

/** The video id in a youtu.be/ID, watch?v=ID, shorts/ID or live/ID link. */
function videoId(url: URL): string | null {
  const host = url.hostname.toLowerCase();
  const path = url.pathname.split("/").filter(Boolean);
  const id = host === "youtu.be" ? path[0] : path[0] === "watch" ? url.searchParams.get("v") : path[0] === "shorts" || path[0] === "live" ? path[1] : null;
  return id && SONG_ID.test(id) ? id : null;
}
