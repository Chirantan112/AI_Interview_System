import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, UserPreference } from '../types';
import { authApi, userApi } from '../services/api';

interface AuthContextType {
  user: User | null;
  preference: UserPreference | null;
  token: string | null;
  loading: boolean;
  login: (token: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  updatePreference: (pref: Partial<UserPreference>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [preference, setPreference] = useState<UserPreference | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('interviewprep_token'));
  const [loading, setLoading] = useState<boolean>(true);

  const fetchUserData = async () => {
    try {
      const meRes = await authApi.getMe();
      setUser(meRes.data);
      if (meRes.data.preference) {
        setPreference(meRes.data.preference);
      } else {
        const prefRes = await userApi.getPreference();
        setPreference(prefRes.data);
      }
    } catch (err) {
      console.error("Failed to load user session", err);
      logout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchUserData();
    } else {
      setUser(null);
      setPreference(null);
      setLoading(false);
    }
  }, [token]);

  const login = async (newToken: string) => {
    localStorage.setItem('interviewprep_token', newToken);
    setToken(newToken);
    setLoading(true);
    await fetchUserData();
  };

  const register = async (name: string, email: string, password: string) => {
    const res = await authApi.register(name, email, password);
    await login(res.data.access_token);
  };

  const logout = () => {
    localStorage.removeItem('interviewprep_token');
    setToken(null);
    setUser(null);
    setPreference(null);
    setLoading(false);
  };

  const refreshUser = async () => {
    if (token) {
      await fetchUserData();
    }
  };

  const updatePreference = async (pref: Partial<UserPreference>) => {
    const res = await userApi.updatePreference(pref);
    setPreference(res.data);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        preference,
        token,
        loading,
        login,
        register,
        logout,
        refreshUser,
        updatePreference,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
