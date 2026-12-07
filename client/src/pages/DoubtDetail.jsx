import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client.js";
import { useAction, useApi } from "../hooks/useApi.js";
import StatusPill from "../components/StatusPill.jsx";
import Translatable from "../components/Translatable.jsx";
import ReadingLanguageSelector from "../components/ReadingLanguageSelector.jsx";
import { formatTime, timeAgo } from "../utils/format.js";

export default function DoubtDetail() {
  const { doubtId } = useParams();
  const navigate = useNavigate();
  const { data: d, error, loading, reload } = useApi(() => api.getDoubt(doubtId), [doubtId]);
  const act = useAction(reload);
  const [body, setBody] = useState("");

  if (loading && !d) return <p className="muted">Loading…</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div className="stack">
      <div className="row-between">
        <Link to={`/video/${d.video.id}`} className="link small">← {d.course.title} · Video {d.video.position} at {formatTime(d.timestampSec)}</Link>
        <ReadingLanguageSelector />
      </div>
      <section className="card">
        <div className="row-between">
          <span className="small muted">{d.author.name} · {timeAgo(d.createdAt)}</span>
          <StatusPill d={d} />
        </div>
        <Translatable kind="doubt" id={d.id} text={d.body} language={d.language} />
        <div className="row small">
          {!d.mine && (
            <button className="btn btn-small" disabled={act.busy} onClick={() => act.run(() => api.toggleMeToo(d.id))}>
              {d.iMeToo ? "✓ Me too" : "Me too"} ({d.meTooCount})
            </button>
          )}
          {d.canModerate && (
            <button
              className="btn btn-small btn-danger"
              onClick={() => act.run(async () => { await api.removeDoubt(d.id); navigate("/trainer"); })}
            >
              Remove doubt
            </button>
          )}
        </div>
      </section>

      {act.error && <p className="error">{act.error}</p>}
      <h2>Answers · {d.answers.length}</h2>
      {d.answers.map((a) => (
        <article key={a.id} className={`card ${a.accepted ? "card-accepted" : ""}`}>
          <div className="row-between small">
            <span>
              <b>{a.author.name}</b> {a.author.role === "trainer" && <span className="pill">Trainer</span>} <span className="muted">· {timeAgo(a.createdAt)}</span>
            </span>
            <span className="row">
              {a.accepted && <span className="pill pill-blue">Accepted</span>}
              {a.verified && <span className="pill pill-green">Verified by {a.verifiedByName}</span>}
            </span>
          </div>
          <Translatable kind="answer" id={a.id} text={a.body} language={a.language} />
          <div className="row small">
            <button className="btn btn-small" disabled={a.mine || act.busy} onClick={() => act.run(() => api.toggleVote(a.id))}>
              ▲ {a.votes} {a.iVoted ? "· voted" : ""}
            </button>
            {d.canAccept && (
              <button className="btn btn-small" disabled={act.busy} onClick={() => act.run(() => api.acceptAnswer(a.id))}>
                {a.accepted ? "Unaccept" : "Accept answer"}
              </button>
            )}
            {d.canModerate && (
              <>
                <button className="btn btn-small" disabled={act.busy} onClick={() => act.run(() => api.verifyAnswer(a.id))}>
                  {a.verified ? "Remove verification" : "Verify"}
                </button>
                <button className="btn btn-small btn-danger" disabled={act.busy} onClick={() => act.run(() => api.removeAnswer(a.id))}>
                  Remove
                </button>
              </>
            )}
          </div>
        </article>
      ))}
      {d.answers.length === 0 && <p className="muted">No answers yet.</p>}

      {d.canAnswer && (
        <section className="card">
          <textarea rows={3} placeholder="Share what you know…" value={body} onChange={(e) => setBody(e.target.value)} />
          <button
            className="btn btn-primary"
            disabled={act.busy || body.trim().length < 2}
            onClick={() => act.run(async () => { await api.createAnswer(d.id, body); setBody(""); })}
          >
            Post answer
          </button>
        </section>
      )}
    </div>
  );
}
