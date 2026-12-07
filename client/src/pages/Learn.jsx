import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { useApi } from "../hooks/useApi.js";
import { formatTime } from "../utils/format.js";

export default function Learn() {
  const { data: courses, error, loading } = useApi(() => api.getCourses());
  if (loading) return <p className="muted">Loading…</p>;
  if (error) return <p className="error">{error}</p>;
  return (
    <div className="stack">
      <h1>Your courses</h1>
      {courses.length === 0 && <p className="muted">No courses yet.</p>}
      {courses.map((c) => (
        <section key={c.cohortCourseId} className="card">
          <div className="row-between">
            <h2>{c.title}</h2>
            <Link className="small link" to={`/doubts?courseId=${c.id}`}>Doubts →</Link>
          </div>
          <p className="muted small">{c.description} · Trainer: {c.trainerName}</p>
          <ol className="video-list">
            {c.videos.map((v) => (
              <li key={v.id}>
                {v.locked ? (
                  <span className="muted">🔒 Video {v.position}: {v.title}</span>
                ) : (
                  <Link to={`/video/${v.id}`}>
                    {v.completed ? "✅" : "▶️"} Video {v.position}: {v.title}
                  </Link>
                )}
                <span className="small muted"> {formatTime(v.durationSec)}</span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
