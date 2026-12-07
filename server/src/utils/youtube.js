/** Extract a YouTube video id from watch, youtu.be, embed or shorts URLs. */
export function youtubeIdFrom(url) {
  const m = String(url || "").match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m?.[1] ?? null;
}
