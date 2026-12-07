import { useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client.js";
import { useAction, useApi } from "../hooks/useApi.js";
import { useAuth } from "../context/AuthContext.jsx";
import LessonPlayer from "../components/LessonPlayer.jsx";
import DoubtCard from "../components/DoubtCard.jsx";
import { formatTime, NEARBY_WINDOW_SEC } from "../utils/format.js";

export default function Video() {
  const { videoId } = useParams();
  const { user } = useAuth();
  const { data, error, loading, reload } = useApi(() => api.getVideo(videoId), [videoId]);
  const ref = useRef(null);
  const [now, setNow] = useState(0);
  const [realDuration, setRealDuration] = useState(null);
  const [asking, setAsking] = useState(null);
  const complete = useAction(reload);
  const sorted = useMemo(() => [...(data?.doubts ?? [])].sort((a, b) => a.timestampSec - b.timestampSec), [data]);

  if (loading && !data) return <p className="muted">Loading…</p>;
  if (error) return <p className="error">{error}</p>;
  const { course, video, doubts } = data;
  const isStudent = user.role === "student";
  const duration = realDuration ?? video.durationSec;
  const next = course.videos.find((v) => v.position === video.position + 1);

  if (video.locked) {
    return (
      <div className="card center">
        <p><b>Video {video.position} is locked.</b></p>
        <p className="muted">Its doubts appear once you finish Video {video.position - 1}.</p>
        <Link to="/learn" className="link">← Back to courses</Link>
      </div>
    );
  }

  const seek = (t) => {
    ref.current?.seek(t);
    setNow(t);
  };

  return (
    <div className="stack">
      <Link to="/learn" className="link small">← Courses</Link>
      <div>
        <p className="muted small">{course.title} · Video {video.position}</p>
        <h1>{video.title}</h1>
      </div>
      <div className="player">
        <LessonPlayer ref={ref} url={video.url} youtubeId={video.youtubeId} onTime={setNow} onDuration={setRealDuration} />
      </div>

      <div>
        <div className="timeline" aria-label="Doubts on the timeline">
          <div className="timeline-progress" style={{ width: `${(Math.min(now, duration) / duration) * 100}%` }} />
          {sorted.map((d) => (
            <button
              key={d.id}
              className={`marker ${d.hasVerified ? "marker-green" : ""}`}
              title={`${formatTime(d.timestampSec)} · ${d.body}`}
              aria-label={`Jump to doubt at ${formatTime(d.timestampSec)}`}
              style={{ left: `${(Math.min(d.timestampSec, duration) / duration) * 100}%` }}
              onClick={() => seek(d.timestampSec)}
            />
          ))}
        </div>
        <p className="row-between small muted">
          <span>{formatTime(now)} / {formatTime(duration)}</span>
          <span>Dots mark doubts</span>
        </p>
      </div>

      {isStudent && (
        <div className="row">
          <button
            className="btn btn-accent"
            onClick={() => {
              ref.current?.pause();
              setAsking(Math.floor(ref.current?.getCurrentTime() ?? now));
            }}
          >
            + Ask a doubt at {formatTime(now)}
          </button>
          {video.completed ? (
            <span className="ok">✓ Completed</span>
          ) : (
            <button className="btn" disabled={complete.busy} onClick={() => complete.run(() => api.completeVideo(video.id))}>
              Mark as completed
            </button>
          )}
          {video.completed && next && <Link className="link" to={`/video/${next.id}`}>Next: Video {next.position} →</Link>}
          {complete.error && <span className="error">{complete.error}</span>}
        </div>
      )}

      {asking !== null && (
        <AskDoubt
          videoId={video.id}
          timestampSec={asking}
          nearby={doubts.filter((d) => Math.abs(d.timestampSec - asking) <= NEARBY_WINDOW_SEC)}
          onClose={() => setAsking(null)}
          onDone={reload}
        />
      )}

      <section className="stack-sm">
        <h2>Doubts on this video · {doubts.length}</h2>
        {sorted.map((d) => <DoubtCard key={d.id} d={d} showContext={false} />)}
        {doubts.length === 0 && <p className="muted">No doubts yet. Be the first to ask.</p>}
      </section>
    </div>
  );
}

/** Ask form. Shows doubts within a minute first so students can say "Me too" instead of duplicating. */
function AskDoubt({ videoId, timestampSec, nearby, onClose, onDone }) {
  const [body, setBody] = useState("");
  const post = useAction(async () => {
    await onDone();
    onClose();
  });
  const meToo = useAction(onDone);
  return (
    <div className="card ask">
      <div className="row-between">
        <b>Ask at {formatTime(timestampSec)}</b>
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      </div>
      {nearby.length > 0 && (
        <div className="nearby">
          <p className="small"><b>Someone may have asked this already:</b></p>
          {nearby.map((d) => (
            <div key={d.id} className="row-between small nearby-item">
              <Link to={`/doubts/${d.id}`}>{formatTime(d.timestampSec)} · {d.body}</Link>
              {!d.mine && (
                <button className="btn btn-small" disabled={meToo.busy} onClick={() => meToo.run(() => api.toggleMeToo(d.id))}>
                  {d.iMeToo ? "✓ Me too" : "Me too"} ({d.meTooCount})
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      <textarea rows={3} placeholder="What confused you at this moment?" value={body} onChange={(e) => setBody(e.target.value)} />
      <div className="row">
        <button
          className="btn btn-primary"
          disabled={post.busy || body.trim().length < 5}
          onClick={() => post.run(() => api.createDoubt({ videoId, timestampSec, body }))}
        >
          Post to my cohort
        </button>
        {post.error && <span className="error">{post.error}</span>}
      </div>
    </div>
  );
}
