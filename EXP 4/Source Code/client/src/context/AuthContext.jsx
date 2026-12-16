import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = async () => {
    const token = localStorage.getItem('qrbus_token') || sessionStorage.getItem('qrbus_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      setProfile(res.data.profile);
      connectSocket(token);
    } catch (_err) {
      localStorage.removeItem('qrbus_token');
      sessionStorage.removeItem('qrbus_token');
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSession();
    return () => disconnectSocket();
  }, []);

  const login = async (identifier, password, rememberMe = true) => {
    const res = await api.post('/auth/login', { identifier, password });
    const { token, user: loggedUser, profile: userProfile } = res.data;

    if (rememberMe) {
      localStorage.setItem('qrbus_token', token);
      sessionStorage.removeItem('qrbus_token');
    } else {
      sessionStorage.setItem('qrbus_token', token);
      localStorage.removeItem('qrbus_token');
    }

    setUser(loggedUser);
    setProfile(userProfile);
    connectSocket(token);
    return loggedUser;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    const { token, user: newUser, profile: newProfile } = res.data;
    localStorage.setItem('qrbus_token', token);
    setUser(newUser);
    setProfile(newProfile);
    connectSocket(token);
    return newUser;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (_err) {
      // Clear local session regardless of network response
    }
    localStorage.removeItem('qrbus_token');
    sessionStorage.removeItem('qrbus_token');
    disconnectSocket();
    setUser(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, register, logout, refreshAuth: loadSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
