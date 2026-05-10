import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user')) || null; }
    catch { return null; }
  });

  // Keep token in state too so components that call getToken() always get fresh value
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);

  function saveUser(newToken, userData) {
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);
  }

  function updateUser(newData) {
    const nextUser = { ...user, ...newData };
    // Add cache-buster to avatar URL if it changed
    if (newData.avatarUrl && newData.avatarUrl !== user?.avatarUrl) {
      const separator = newData.avatarUrl.includes('?') ? '&' : '?';
      nextUser.avatarUrl = `${newData.avatarUrl}${separator}v=${Date.now()}`;
    }
    localStorage.setItem('user', JSON.stringify(nextUser));
    setUser(nextUser);
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  }

  // Always read from localStorage so it's fresh even across tabs
  function getToken() {
    return localStorage.getItem('token');
  }

  return (
    <AuthContext.Provider value={{ user, token, saveUser, updateUser, logout, getToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);