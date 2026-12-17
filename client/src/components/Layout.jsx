import { Link, NavLink, Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { useSubmit } from '../hooks/useSubmit.js';
import { Brand } from './Brand.jsx';
import { ErrorMessage } from './Feedback.jsx';

export function Layout() {
  const { user, logout } = useAuth();
  const { submit, submitting, error } = useSubmit(logout);

  return (
    <div className="shell">
      <header className="sidebar">
        <Link to="/" className="home">
          <Brand />
        </Link>
        <nav aria-label="Main">
          <NavLink to="/" end>
            Dashboard
          </NavLink>
          <NavLink to="/incidents">Incidents</NavLink>
        </nav>
        <div className="account">
          <p>
            <strong>{user.name}</strong>
            <span className="role">{user.role}</span>
          </p>
          <button
            type="button"
            className="button quiet"
            onClick={() => submit()}
            disabled={submitting}
          >
            Log out
          </button>
        </div>
      </header>
      <main className="page">
        <ErrorMessage error={error} />
        <Outlet />
      </main>
    </div>
  );
}
