import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { fetchMe, loginRequest, logoutRequest, registerRequest } from '../api/client';

// Compte choisi via « Changer de compte », conservé jusqu'à la reconnexion.
export const PENDING_ACCOUNT_KEY = 'atb_pending_account';

export function getPendingAccount() {
  try {
    return JSON.parse(sessionStorage.getItem(PENDING_ACCOUNT_KEY) || 'null');
  } catch {
    return null;
  }
}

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
    const pending = getPendingAccount();
    const data = await loginRequest({ email, password, account_id: pending?.id });
    sessionStorage.removeItem(PENDING_ACCOUNT_KEY);
    return applySession(data);
  };

  const register = async (payload) => {
    const data = await registerRequest(payload);
    return applySession(data);
  };

  const logout = useCallback(() => {
    // Ferme aussi la session côté serveur (jeton invalidé), sans bloquer l'interface.
    if (localStorage.getItem('atb_token')) logoutRequest().catch(() => {});
    localStorage.removeItem('atb_token');
    setToken(null);
    setUser(null);
  }, []);

  /** Mémorise le compte choisi puis ferme la session : reconnexion obligatoire. */
  const switchAccount = useCallback(
    async (account) => {
      sessionStorage.setItem(
        PENDING_ACCOUNT_KEY,
        JSON.stringify({
          id: account.id,
          account_type: account.account_type,
          account_number: account.account_number,
        })
      );
      try {
        await logoutRequest();
      } catch {
        // la session locale est fermée quoi qu'il arrive
      }
      localStorage.removeItem('atb_token');
      setToken(null);
      setUser(null);
    },
    []
  );

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      login,
      register,
      logout,
      switchAccount,
      isAdmin: user?.role === 'admin',
    }),
    [user, token, loading, logout, switchAccount]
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
