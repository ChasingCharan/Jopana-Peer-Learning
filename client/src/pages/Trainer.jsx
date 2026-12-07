import { api } from "../api/client.js";
import { useApi } from "../hooks/useApi.js";
import DoubtCard from "../components/DoubtCard.jsx";

export default function Trainer() {
  const { data, error, loading } = useApi(() => api.trainerInbox());
  return (
    <div className="stack">
      <h1>Unresolved doubts</h1>
      <p className="muted small">Doubts in the courses you teach with no accepted or verified answer.</p>
      {loading && <p className="muted">Loading…</p>}
      {error && <p className="error">{error}</p>}
      {data?.map((d) => <DoubtCard key={d.id} d={d} />)}
      {data?.length === 0 && <p className="muted">All caught up.</p>}
    </div>
  );
}
