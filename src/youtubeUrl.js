/**
 * YouTube URL helpers.
 *
 * The same video can reach the container under several URL spellings: the
 * scraper returns plain `watch?v=<id>` links, while yt-dlp and the "videos" tab
 * often carry tracking params (`pp=`, `si=`, `t=`, `list=`). Comparing raw
 * strings makes the very same video look like a new one, so everything that
 * decides "is this a new episode?" compares video ids instead.
 */

// 11-character video id, either as `v=` query param or as a path segment
// (youtu.be/<id>, /shorts/<id>, /live/<id>, /embed/<id>).
const VIDEO_ID_RE = /(?:[?&]v=|\/(?:shorts|live|embed|v)\/|youtu\.be\/)([A-Za-z0-9_-]{11})/;

/** Returns the 11-character video id from a YouTube URL, or null. */
export function videoId(url) {
  if (!url || typeof url !== 'string') return null;
  const match = VIDEO_ID_RE.exec(url);
  return match ? match[1] : null;
}

/**
 * True when both URLs point at the same YouTube video. Falls back to a plain
 * string comparison for non-YouTube URLs (or when no id can be extracted).
 */
export function isSameVideo(a, b) {
  if (!a || !b) return false;
  const idA = videoId(a);
  const idB = videoId(b);
  if (idA && idB) return idA === idB;
  return a === b;
}
