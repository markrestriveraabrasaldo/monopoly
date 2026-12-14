import { PLAYLIST_ID } from "@mte/engine";

const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be", "www.youtube-nocookie.com"]);

/**
 * The YouTube playlist id in what the host pasted: a playlist or video link with `list=`, or a bare id.
 * A link to one song becomes YouTube's Mix for that song, so the board keeps playing similar songs.
 * Returns null for anything else, so only a playlist id ever leaves the phone.
 */
export function playlistId(input: string): string | null {
  // Drop invisible characters some keyboards and share sheets add, and the HTML form of "&".
  const text = input
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, "")
    .trim()
    .replace(/&amp;/gi, "&");
  if (!text) return null;
  if (PLAYLIST_ID.test(text)) return text;
  // Share sheets can add words around the link ("Check out this playlist: https://…"): use the link itself.
  const found = text.match(/(?:https?:\/\/)?(?:[a-z0-9-]+\.)*(?:youtube\.com|youtu\.be|youtube-nocookie\.com)\/\S*/i);
  if (found && found[0] !== text) return playlistId(found[0]);
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (!YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) return null;
  const list = url.searchParams.get("list") ?? text.match(/[?&]list=([A-Za-z0-9_-]{10,64})/)?.[1] ?? null;
  if (list && PLAYLIST_ID.test(list)) return list;
  // A single song's link: play YouTube's Mix that starts from that song (its id is "RD" and the video id).
  const video = videoId(url);
  return video ? `RD${video}` : null;
}

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

/** The video id in a youtu.be/ID, watch?v=ID, shorts/ID or live/ID link. */
function videoId(url: URL): string | null {
  const host = url.hostname.toLowerCase();
  const path = url.pathname.split("/").filter(Boolean);
  const id = host === "youtu.be" ? path[0] : path[0] === "watch" ? url.searchParams.get("v") : path[0] === "shorts" || path[0] === "live" ? path[1] : null;
  return id && VIDEO_ID.test(id) ? id : null;
}
