import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import Header from "./components/Header.jsx";
import Home from "./pages/Home.jsx";
import Learn from "./pages/Learn.jsx";
import Video from "./pages/Video.jsx";
import Doubts from "./pages/Doubts.jsx";
import DoubtDetail from "./pages/DoubtDetail.jsx";
import Trainer from "./pages/Trainer.jsx";
import Notifications from "./pages/Notifications.jsx";

function Protected({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="muted">Loading…</p>;
  if (!user) return <Navigate to="/" replace />;
  if (role && user.role !== role) return <Navigate to="/learn" replace />;
  return children;
}

export default function App() {
  return (
    <>
      <Header />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/learn" element={<Protected><Learn /></Protected>} />
          <Route path="/video/:videoId" element={<Protected><Video /></Protected>} />
          <Route path="/doubts" element={<Protected><Doubts /></Protected>} />
          <Route path="/doubts/:doubtId" element={<Protected><DoubtDetail /></Protected>} />
          <Route path="/trainer" element={<Protected role="trainer"><Trainer /></Protected>} />
          <Route path="/notifications" element={<Protected><Notifications /></Protected>} />
          <Route path="*" element={<p className="muted">Page not found.</p>} />
        </Routes>
      </main>
    </>
  );
}
