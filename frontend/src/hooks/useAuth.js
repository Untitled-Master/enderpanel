import { useState, useEffect, useCallback } from 'react';

export default function useAuth() {
  const [user, setUser] = useState(() => localStorage.getItem('username'));
  const [token, setToken] = useState(() => localStorage.getItem('token'));

  const isAuthenticated = !!token;

  const login = useCallback((username, newToken) => {
    localStorage.setItem('username', username);
    localStorage.setItem('token', newToken);
    setUser(username);
    setToken(newToken);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('username');
    localStorage.removeItem('token');
    setUser(null);
    setToken(null);
  }, []);

  return { user, token, isAuthenticated, login, logout };
}
