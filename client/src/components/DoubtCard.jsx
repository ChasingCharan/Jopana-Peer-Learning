import { Link } from "react-router-dom";
import StatusPill from "./StatusPill.jsx";
import { formatTime, timeAgo } from "../utils/format.js";

export default function DoubtCard({ d, showContext = true }) {
  return (
    <Link to={`/doubts/${d.id}`} className="card doubt-card">
      <div className="row-between">
        <span className="small muted">
          {showContext && `${d.course.title} · Video ${d.video.position} · `}
          <b className="time">{formatTime(d.timestampSec)}</b>
        </span>
        <StatusPill d={d} />
      </div>
      <p className="doubt-body">{d.body}</p>
      {d.topAnswer && <p className="small muted clamp">↳ {d.topAnswer.body}</p>}
      <p className="small muted">
        {d.author.name} · {timeAgo(d.createdAt)}
        {d.meTooCount > 0 && ` · ${d.meTooCount} also stuck here`}
      </p>
    </Link>
  );
}
