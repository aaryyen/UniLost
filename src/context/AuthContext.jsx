import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import authService from '../services/authService';

// ─── Context ──────────────────────────────────────────────────────────────────
const AuthContext = createContext(null);

// ─── Provider ─────────────────────────────────────────────────────────────────
export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [token, setToken]     = useState(null);
  const [loading, setLoading] = useState(true);

  // Rehydrate session from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem('unilost_token');
    const storedUser  = localStorage.getItem('unilost_user');
    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem('unilost_token');
        localStorage.removeItem('unilost_user');
      }
    }
    setLoading(false);
  }, []);

  /**
   * Log in — persists token and user to localStorage.
   */
  const login = useCallback(async (credentials) => {
    const { user: loggedInUser, token: newToken } = await authService.login(credentials);
    setUser(loggedInUser);
    setToken(newToken);
    localStorage.setItem('unilost_token', newToken);
    localStorage.setItem('unilost_user', JSON.stringify(loggedInUser));
    return loggedInUser;
  }, []);

  /**
   * Register — persists token and user to localStorage.
   */
  const register = useCallback(async (data) => {
    const { user: newUser, token: newToken } = await authService.register(data);
    setUser(newUser);
    setToken(newToken);
    localStorage.setItem('unilost_token', newToken);
    localStorage.setItem('unilost_user', JSON.stringify(newUser));
    return newUser;
  }, []);

  /**
   * Log out — clears state and localStorage.
   */
  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
    setToken(null);
    localStorage.removeItem('unilost_token');
    localStorage.removeItem('unilost_user');
  }, []);

  const value = { user, token, loading, login, register, logout, isAuthenticated: !!user };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export default AuthContext;
