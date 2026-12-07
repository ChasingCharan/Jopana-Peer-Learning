import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Header() {
  const { user, unread, signOut } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="header">
      <div className="container header-row">
        <Link to={user ? (user.role === "trainer" ? "/trainer" : "/learn") : "/"} className="brand">
          <span className="brand-mark">J</span> Jopana Peer Learning
        </Link>
        {user && (
          <nav className="nav">
            {user.role === "trainer" && <NavLink to="/trainer">Inbox</NavLink>}
            <NavLink to="/learn">Courses</NavLink>
            <NavLink to="/doubts">Doubts</NavLink>
            <NavLink to="/notifications">
              Notifications{unread > 0 && <span className="badge">{unread}</span>}
            </NavLink>
            <span className="muted small">{user.name}</span>
            <button className="btn btn-ghost" onClick={() => { signOut(); navigate("/"); }}>Switch user</button>
          </nav>
        )}
      </div>
    </header>
  );
}
