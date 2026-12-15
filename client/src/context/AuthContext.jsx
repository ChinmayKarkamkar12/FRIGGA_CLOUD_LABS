import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setUnauthorizedHandler } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState(null);

  // The cookie is hidden from scripts, so only the server knows who is logged in.
  const checkSession = useCallback(async () => {
    setChecking(true);
    setError(null);
    try {
      setUser((await api.get('/auth/me')).user);
    } catch (err) {
      if (err.status !== 401) setError(err);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    checkSession();
    return () => setUnauthorizedHandler(() => {});
  }, [checkSession]);

  const value = useMemo(
    () => ({
      user,
      checking,
      error,
      checkSession,
      login: async (credentials) => setUser((await api.post('/auth/login', credentials)).user),
      register: async (details) => setUser((await api.post('/auth/register', details)).user),
      logout: async () => {
        await api.post('/auth/logout');
        setUser(null);
      },
    }),
    [user, checking, error, checkSession],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export const useAuth = () => useContext(AuthContext);
