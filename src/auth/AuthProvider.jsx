import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Navigate, Outlet, useLocation, useOutletContext } from 'react-router-dom';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const apiFetch = useCallback(async (url, options = {}) => {
    const headers = new Headers(options.headers || {});
    if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
    const response = await fetch(url, { ...options, headers, credentials: 'same-origin' });
    const type = response.headers.get('content-type') || '';
    const data = type.includes('application/json') ? await response.json() : await response.text();
    if (!response.ok) {
      const error = new Error(data?.message || data?.error || (typeof data === 'string' ? data : `Request failed (${response.status})`));
      error.status = response.status;
      throw error;
    }
    return data;
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const result = await apiFetch('/api/auth/me');
      const currentUser = result?.user ? result.user : result;
      setUser(currentUser || null);
      return currentUser || null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => { refreshSession(); }, [refreshSession]);

  const signIn = useCallback(async credentials => {
    const result = await apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify(credentials) });
    const loggedUser = { ...result.user, mustChangePassword: result.mustChangePassword };
    setUser(loggedUser);
    return loggedUser;
  }, [apiFetch]);

  const signOut = useCallback(async () => {
    try { await apiFetch('/api/auth/logout', { method: 'POST' }); }
    finally { setUser(null); }
  }, [apiFetch]);

  const value = useMemo(() => ({ user, loading, signIn, signOut, apiFetch, refreshSession }), [user, loading, signIn, signOut, apiFetch, refreshSession]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}

export function RequireAuth({ roles }) {
  const auth = useAuth();
  const location = useLocation();
  if (auth.loading) return <div className="min-h-screen flex items-center justify-center bg-off-white text-deep-navy">Loading your session…</div>;
  if (!auth.user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (roles && !roles.includes(auth.user.role)) return <Navigate to={auth.user.role === 'admin' ? '/admin/panel' : '/student/labs-dashboard'} replace />;
  return <Outlet context={auth} />;
}

export function useRouteSession() {
  return useOutletContext();
}