export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी Hindi" },
  { code: "mr", label: "मराठी Marathi" },
  { code: "bn", label: "বাংলা Bengali" },
  { code: "ta", label: "தமிழ் Tamil" },
  { code: "te", label: "తెలుగు Telugu" },
];
export const languageName = (code) => LANGUAGES.find((l) => l.code === code)?.label.split(" ").pop() ?? code;

/** Doubts within this many seconds of each other on one video count as "nearby". */
export const NEARBY_WINDOW_SEC = 60;

export function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function timeAgo(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
  const d = Math.floor(diff / 86400);
  return d === 1 ? "yesterday" : `${d} days ago`;
}
