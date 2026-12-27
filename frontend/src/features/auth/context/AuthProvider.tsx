import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { authApi, getSession } from '../api/authApi';
import { onUnauthorized } from '../api/authTransport';
import { AuthContext, type AuthState } from './AuthContext';

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'checking' });
  const authenticated = useRef(false);
  const pending = useRef<AbortController | null>(null);
  const inFlight = useRef(false);
  const signingOut = useRef(false);

  const check = useCallback(async (foreground = false) => {
    if (inFlight.current || signingOut.current) return;
    const controller = new AbortController();
    pending.current = controller;
    inFlight.current = true;
    if (foreground) setState({ status: 'checking' });
    // Distinguish a slow/unavailable backend from an anonymous session.
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    try {
      const user = await getSession(controller.signal);
      if (pending.current !== controller || signingOut.current) return;
      if (user) {
        authenticated.current = true;
        setState({ status: 'authenticated', user });
      } else if (authenticated.current) {
        // Full reload discards all provider state, RTK Query caches and
        // in-memory credentials and terminates component-owned live sockets.
        window.location.replace('/app/login');
      } else {
        setState({ status: 'anonymous' });
      }
    } catch {
      if (pending.current === controller && !signingOut.current && !authenticated.current)
        setState({ status: 'error' });
    } finally {
      window.clearTimeout(timeout);
      if (pending.current === controller) {
        pending.current = null;
        inFlight.current = false;
      }
    }
  }, []);

  useEffect(() => {
    void check(true);
    const off = onUnauthorized(() => { if (authenticated.current) void check(); });
    const visibility = () => { if (!document.hidden && authenticated.current) void check(); };
    document.addEventListener('visibilitychange', visibility);
    // Observe cookie changes across tabs without continuously refreshing
    // idle sessions in hidden tabs.
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'im:logout') window.location.replace('/app/login');
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', visibility);
    const restore = (event: PageTransitionEvent) => { if (event.persisted) window.location.reload(); };
    window.addEventListener('pageshow', restore);
    return () => {
      const controller = pending.current;
      pending.current = null;
      inFlight.current = false;
      controller?.abort();
      off();
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', visibility);
      window.removeEventListener('pageshow', restore);
    };
  }, [check]);

  const logout = useCallback(async () => {
    signingOut.current = true;
    pending.current?.abort();
    try {
      await authApi.logout();
      try {
        sessionStorage.removeItem('im:return-to');
        localStorage.setItem('im:logout', String(Date.now()));
      } catch { /* storage is optional */ }
      window.location.replace('/app/login');
    } catch (error) {
      signingOut.current = false;
      // If the session expired before logout, a probe safely clears local state.
      void check();
      throw error;
    }
  }, [check]);

  return <AuthContext.Provider value={{ state, retry: () => { void check(true); }, logout }}>
    {children}
  </AuthContext.Provider>;
}
