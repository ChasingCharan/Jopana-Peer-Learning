export default function StatusPill({ d }) {
  if (d.hasVerified) return <span className="pill pill-green">Trainer verified</span>;
  if (d.accepted) return <span className="pill pill-blue">Answered</span>;
  if (d.answerCount > 0) return <span className="pill">{d.answerCount} answer{d.answerCount > 1 ? "s" : ""}</span>;
  return <span className="pill pill-amber">Waiting for answers</span>;
}
