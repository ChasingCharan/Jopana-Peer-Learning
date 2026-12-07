// All data comes from the Express REST API. The token from POST /session is sent as a Bearer header.
const BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "") + "/api/v1";
const TOKEN_KEY = "jopana_token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY)),
};

async function request(method, path, body) {
  const token = tokenStore.get();
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Cannot reach the server. Is the API running?");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  // Session
  getSession: () => request("GET", "/session"),
  listUsers: () => request("GET", "/users"),
  switchUser: (userId) => request("POST", "/session", { userId }),
  setLanguage: (language) => request("PATCH", "/me/language", { language }),
  // Learning
  getCourses: () => request("GET", "/courses"),
  getVideo: (id) => request("GET", `/videos/${id}`),
  completeVideo: (id) => request("POST", `/videos/${id}/complete`),
  // Doubts
  listDoubts: (f = {}) => request("GET", `/doubts?${new URLSearchParams(Object.entries(f).filter(([, v]) => v))}`),
  getDoubt: (id) => request("GET", `/doubts/${id}`),
  createDoubt: (input) => request("POST", "/doubts", input),
  removeDoubt: (id) => request("DELETE", `/doubts/${id}`),
  createAnswer: (doubtId, body) => request("POST", `/doubts/${doubtId}/answers`, { body }),
  toggleMeToo: (id) => request("POST", `/doubts/${id}/me-too`),
  // Answers
  toggleVote: (id) => request("POST", `/answers/${id}/vote`),
  acceptAnswer: (id) => request("POST", `/answers/${id}/accept`),
  verifyAnswer: (id) => request("POST", `/answers/${id}/verify`),
  removeAnswer: (id) => request("DELETE", `/answers/${id}`),
  // Trainer + notifications
  trainerInbox: () => request("GET", "/trainer/inbox"),
  getNotifications: () => request("GET", "/notifications"),
  readNotifications: () => request("POST", "/notifications/read"),
  translate: (kind, id) => request("POST", "/translate", { kind, id }),
};
