import { useEffect } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { useApi } from "../hooks/useApi.js";
import { useAuth } from "../context/AuthContext.jsx";
import { formatTime, timeAgo } from "../utils/format.js";

const TEXT = {
  "doubt.answered": "answered your doubt",
  "answer.accepted": "accepted your answer",
  "answer.verified": "verified your answer",
  "doubt.created_on_completed": "asked a doubt on a video you completed",
};

export default function Notifications() {
  const { data, error, loading } = useApi(() => api.getNotifications());
  const { refresh } = useAuth();

  useEffect(() => {
    if (!data?.some((n) => !n.read)) return undefined;
    const t = setTimeout(async () => {
      await api.readNotifications();
      refresh();
    }, 1500);
    return () => clearTimeout(t);
  }, [data, refresh]);

  return (
    <div className="stack">
      <h1>Notifications</h1>
      {loading && <p className="muted">Loading…</p>}
      {error && <p className="error">{error}</p>}
      {data?.map((n) => (
        <Link key={n.id} to={n.doubt ? `/doubts/${n.doubt.id}` : "#"} className={`card ${n.read ? "" : "card-unread"}`}>
          <p><b>{n.actorName ?? "Someone"}</b> {TEXT[n.type] ?? n.type}</p>
          <p className="small muted">
            {n.doubt && `${n.doubt.courseTitle} · Video ${n.doubt.videoPosition} at ${formatTime(n.doubt.timestampSec)} · `}
            {timeAgo(n.createdAt)}
          </p>
        </Link>
      ))}
      {data?.length === 0 && <p className="muted">No notifications yet.</p>}
    </div>
  );
}
