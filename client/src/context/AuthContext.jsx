import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { fetchMe, loginRequest, registerRequest } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('atb_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    fetchMe()
      .then(setUser)
      .catch(() => {
        localStorage.removeItem('atb_token');
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const applySession = (data) => {
    localStorage.setItem('atb_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const login = async (email, password) => {
    const data = await loginRequest({ email, password });
    return applySession(data);
  };

  const register = async (payload) => {
    const data = await registerRequest(payload);
    return applySession(data);
  };

  const logout = useCallback(() => {
    localStorage.removeItem('atb_token');
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      login,
      register,
      logout,
      isAdmin: user?.role === 'admin',
    }),
    [user, token, loading, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Logs out a client session as soon as they leave /client/* */
export function ClientSessionGuard() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const prevPath = useRef(location.pathname);

  useEffect(() => {
    const wasClient = prevPath.current.startsWith('/client');
    const isClient = location.pathname.startsWith('/client');
    prevPath.current = location.pathname;

    if (wasClient && !isClient && user?.role === 'client') {
      logout();
    }
  }, [location.pathname, user, logout]);

  return null;
}

export function useAuth() {
  return useContext(AuthContext);
}
