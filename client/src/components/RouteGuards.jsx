import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorMessage, Loading } from './Feedback.jsx';

/** Waits for the session check, so a refresh does not flash the login page. */
function SessionGate({ children }) {
  const { checking, error, checkSession } = useAuth();
  if (checking) return <Loading />;
  if (error) {
    return (
      <main className="page">
        <ErrorMessage error={error} onRetry={checkSession} />
      </main>
    );
  }
  return children;
}

function RequireUser() {
  const { user } = useAuth();
  const location = useLocation();
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: location }} />;
}

function RequireGuest() {
  const { user } = useAuth();
  const location = useLocation();
  return user ? <Navigate to={location.state?.from ?? '/'} replace /> : <Outlet />;
}

export const ProtectedRoute = () => (
  <SessionGate>
    <RequireUser />
  </SessionGate>
);

export const GuestRoute = () => (
  <SessionGate>
    <RequireGuest />
  </SessionGate>
);
