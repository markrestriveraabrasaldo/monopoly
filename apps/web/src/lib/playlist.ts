import { PLAYLIST_ID } from "@mte/engine";

const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be", "www.youtube-nocookie.com"]);

/**
 * The YouTube playlist id in what the host pasted: a playlist or video link with `list=`, or a bare id.
 * Returns null for anything else, so only a playlist id ever leaves the phone.
 */
export function playlistId(input: string): string | null {
  const text = input.trim();
  if (!text) return null;
  if (PLAYLIST_ID.test(text)) return text;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (!YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) return null;
  const list = url.searchParams.get("list");
  return list && PLAYLIST_ID.test(list) ? list : null;
}
