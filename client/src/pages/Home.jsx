import { useNavigate } from "react-router-dom";
import { api } from "../api/client.js";
import { useApi } from "../hooks/useApi.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Home() {
  const { data: users, error, loading } = useApi(() => api.listUsers());
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const pick = async (u) => {
    const me = await signIn(u.id);
    navigate(me.role === "trainer" ? "/trainer" : "/learn");
  };

  return (
    <div className="stack">
      <section className="hero">
        <p className="small">Jopana Academy</p>
        <h1>Ask your cohort, right at the moment you got stuck.</h1>
        <p>Doubts are pinned to a course, a video and a timestamp. Peers answer, trainers verify. Choose anyone below to try it. All people and data are mock.</p>
      </section>
      {loading && <p className="muted">Loading…</p>}
      {error && <p className="error">{error}</p>}
      {users && (
        <>
          <UserGroup title="Trainers" users={users.filter((u) => u.role === "trainer")} onPick={pick} />
          <UserGroup title="Students" users={users.filter((u) => u.role === "student")} onPick={pick} />
        </>
      )}
    </div>
  );
}

function UserGroup({ title, users, onPick }) {
  return (
    <section>
      <h2>{title}</h2>
      <div className="grid-2">
        {users.map((u) => (
          <button key={u.id} className="card user-card" onClick={() => onPick(u)}>
            <span className="avatar">{u.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}</span>
            <span>
              <b>Continue as {u.name}</b>
              <span className="small muted block">{u.headline}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
