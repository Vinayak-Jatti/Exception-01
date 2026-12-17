import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { disconnectSocket, reconnectSocket } from '../../../shared/lib/socketClient.js';
import { fetchMeApi, logoutApi } from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(null);
  const [loading, setLoading] = useState(true);

  const establishSession = useCallback((nextUser) => {
    setUserState(nextUser);
    if (nextUser) {
      reconnectSocket();
    } else {
      disconnectSocket();
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchMeApi(controller.signal)
      .then((res) => establishSession(res?.data?.user || null))
      .catch((err) => {
        if (err.name !== 'AbortError') establishSession(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [establishSession]);

  useEffect(() => {
    const handleUnauthorized = () => establishSession(null);
    window.addEventListener('dm:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('dm:unauthorized', handleUnauthorized);
  }, [establishSession]);

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } catch {
      // Clear local auth state even if network/cookie already expired.
    } finally {
      establishSession(null);
    }
  }, [establishSession]);

  const can = useCallback(
    (permission) => Array.isArray(user?.permissions) && user.permissions.includes(permission),
    [user]
  );

  const value = useMemo(
    () => ({ user, loading, setUser: establishSession, logout, can }),
    [user, loading, establishSession, logout, can]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
