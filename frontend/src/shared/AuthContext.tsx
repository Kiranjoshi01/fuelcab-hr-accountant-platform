import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, getStoredToken, setStoredToken } from './api';
import { AuthUser, ModuleKey } from './types';

interface AuthContextValue {
  user: AuthUser | null;
  allowedModules: ModuleKey[];
  activeModule: ModuleKey;
  smtpConfigured: boolean;
  loading: boolean;
  setActiveModule: (mod: ModuleKey) => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [allowedModules, setAllowedModules] = useState<ModuleKey[]>([]);
  const [activeModule, setActiveModuleState] = useState<ModuleKey>('HR');
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }

    apiFetch<{
      user: AuthUser;
      allowedModules: ModuleKey[];
      smtpConfigured: boolean;
    }>('/auth/me')
      .then((res) => {
        setUser(res.user);
        setAllowedModules(res.allowedModules);
        setSmtpConfigured(res.smtpConfigured);
        const savedMod = localStorage.getItem('fuelcab_active_module') as ModuleKey | null;
        if (savedMod && res.allowedModules.includes(savedMod)) {
          setActiveModuleState(savedMod);
        } else {
          setActiveModuleState(res.allowedModules[0] || 'HR');
        }
      })
      .catch(() => {
        setStoredToken(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const setActiveModule = (mod: ModuleKey) => {
    if (allowedModules.includes(mod)) {
      setActiveModuleState(mod);
      localStorage.setItem('fuelcab_active_module', mod);
    }
  };

  const login = async (email: string, password: string) => {
    const res = await apiFetch<{
      token: string;
      user: AuthUser;
      allowedModules: ModuleKey[];
      smtpConfigured: boolean;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(res.token);
    setUser(res.user);
    setAllowedModules(res.allowedModules);
    setSmtpConfigured(res.smtpConfigured);
    const defaultMod = res.allowedModules[0] || 'HR';
    setActiveModuleState(defaultMod);
    localStorage.setItem('fuelcab_active_module', defaultMod);
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setAllowedModules([]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        allowedModules,
        activeModule,
        smtpConfigured,
        loading,
        setActiveModule,
        login,
        logout,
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
