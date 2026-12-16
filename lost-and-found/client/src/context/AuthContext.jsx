import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  const refreshNotifications = useCallback(async () => {
    const token = localStorage.getItem('lf_token');
    if (!token) {
      setUnreadNotifications(0);
      setUnreadMessages(0);
      return;
    }
    try {
      const { data } = await api.get('/notifications');
      setUnreadNotifications(data.unreadNotifications || 0);
      setUnreadMessages(data.unreadMessages || 0);
    } catch {
      // Ignore silent polling errors
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = localStorage.getItem('lf_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      await refreshNotifications();
      return data.user;
    } catch {
      localStorage.removeItem('lf_token');
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [refreshNotifications]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    if (!user) return undefined;
    const interval = setInterval(refreshNotifications, 20000);
    return () => clearInterval(interval);
  }, [user, refreshNotifications]);

  const handleAuthSuccess = (token, userData) => {
    localStorage.setItem('lf_token', token);
    setUser(userData);
    refreshNotifications();
    return userData;
  };

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    return handleAuthSuccess(data.token, data.user);
  };

  const register = async (name, email, password) => {
    const { data } = await api.post('/auth/register', { name, email, password });
    return handleAuthSuccess(data.token, data.user);
  };

  const loginWithGoogle = async (payload) => {
    const { data } = await api.post('/auth/google', payload);
    return handleAuthSuccess(data.token, data.user);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors on logout
    }
    localStorage.removeItem('lf_token');
    setUser(null);
    setUnreadNotifications(0);
    setUnreadMessages(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        unreadNotifications,
        unreadMessages,
        login,
        register,
        loginWithGoogle,
        logout,
        refreshProfile,
        refreshNotifications,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
