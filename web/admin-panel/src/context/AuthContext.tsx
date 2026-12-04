import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { api } from '../api/client';

type User = { userId: string; fullName: string; email: string; role: string };
type AuthValue = { user: User | null; login: (email: string, password: string) => Promise<void>; logout: () => void };
const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem('beactive_user');
    return raw ? JSON.parse(raw) as User : null;
  });
  const login = async (email: string, password: string) => {
    const { data } = await api.post('/api/auth/login', { email, password });
    if (!data.token) throw new Error('The API login response did not contain a token.');
    if (String(data.role).toLowerCase() !== 'admin') throw new Error('This account does not have the Admin role.');
    const next: User = { userId: data.userId, fullName: data.fullName, email: data.email, role: data.role };
    localStorage.setItem('beactive_token', data.token);
    localStorage.setItem('beactive_user', JSON.stringify(next));
    setUser(next);
  };
  const logout = () => { localStorage.removeItem('beactive_token'); localStorage.removeItem('beactive_user'); setUser(null); };
  const value = useMemo(() => ({ user, login, logout }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() { const value = useContext(AuthContext); if (!value) throw new Error('useAuth must be used inside AuthProvider'); return value; }
