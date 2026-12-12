import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('shareplate_user') || 'null'));
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem('shareplate_token');
    if (!token) { setLoading(false); return; }
    api.get('/auth/me').then(({ data }) => setUser(data)).catch(() => { localStorage.removeItem('shareplate_token'); localStorage.removeItem('shareplate_user'); setUser(null); }).finally(() => setLoading(false));
  }, []);
  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('shareplate_token', data.token);
    localStorage.setItem('shareplate_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };
  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('shareplate_token', data.token);
    localStorage.setItem('shareplate_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };
  const logout = () => { localStorage.removeItem('shareplate_token'); localStorage.removeItem('shareplate_user'); setUser(null); };
  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
