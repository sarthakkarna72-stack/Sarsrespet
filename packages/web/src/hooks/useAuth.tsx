import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { SessionUser } from '@fieldos/shared';
import * as api from '../lib/api';

interface AuthState {
  user: SessionUser | null;
  tenant: { id: string; name: string; slug: string } | null;
  loading: boolean;
}

interface AuthContextType extends AuthState {
  signup: (data: Parameters<typeof api.signup>[0]) => Promise<void>;
  login: (data: Parameters<typeof api.login>[0]) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    tenant: null,
    loading: true,
  });

  // Check for stored token on mount
  useEffect(() => {
    const token = localStorage.getItem('fieldos_token');
    if (token) {
      api.getMe()
        .then(({ user }) => {
          setState({ user, tenant: null, loading: false });
        })
        .catch(() => {
          localStorage.removeItem('fieldos_token');
          setState({ user: null, tenant: null, loading: false });
        });
    } else {
      setState(s => ({ ...s, loading: false }));
    }
  }, []);

  const signup = async (data: Parameters<typeof api.signup>[0]) => {
    const result = await api.signup(data);
    localStorage.setItem('fieldos_token', result.token);
    setState({ user: result.user, tenant: result.tenant, loading: false });
  };

  const login = async (data: Parameters<typeof api.login>[0]) => {
    const result = await api.login(data);
    localStorage.setItem('fieldos_token', result.token);
    setState({ user: result.user, tenant: result.tenant, loading: false });
  };

  const logout = () => {
    localStorage.removeItem('fieldos_token');
    setState({ user: null, tenant: null, loading: false });
  };

  return (
    <AuthContext.Provider value={{ ...state, signup, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
