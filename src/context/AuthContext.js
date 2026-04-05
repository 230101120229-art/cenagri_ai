import React, { createContext, useState, useEffect } from 'react';
import { normalizeRole } from '../utils/roleRouting';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // check localStorage on mount
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (token && userData) {
      try {
        const parsed = JSON.parse(userData);
        const normalizedUser = {
          ...parsed,
          role: normalizeRole(parsed?.role),
        };
        setUser(normalizedUser);
      } catch (_err) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
      }
    }
    setLoading(false);
  }, []);

  const login = (userData, token) => {
    const normalizedUser = {
      ...userData,
      role: normalizeRole(userData?.role),
    };
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(normalizedUser));
    setUser(normalizedUser);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  const updateUser = (partialData = {}) => {
    setUser((prev) => {
      const merged = {
        ...(prev || {}),
        ...partialData,
        role: normalizeRole((partialData || {}).role || (prev || {}).role),
      };
      localStorage.setItem('user', JSON.stringify(merged));
      return merged;
    });
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
