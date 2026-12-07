import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { authApi } from '../services/api';
import type { User } from '../types/auth';

interface RegisterPayload {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

interface LoginPayload {
  email: string;
  password: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  demoMode: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<User | null>;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(true);

  const refreshProfile = useCallback(async (): Promise<User | null> => {
    try {
      const response = await authApi.getProfile();
      const loadedUser = response.data?.user ?? null;
      setUser(loadedUser);
      return loadedUser;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    authApi
      .getHealth()
      .then((res) => {
        if (typeof res.data?.demoModeDefault === 'boolean') {
          setDemoMode(res.data.demoModeDefault);
        }
      })
      .catch(() => {
        // Keep safe Demo Mode fallback enabled if health check is unreachable
        setDemoMode(true);
      });

    refreshProfile().finally(() => setLoading(false));
  }, [refreshProfile]);

  const register = async (payload: RegisterPayload): Promise<User> => {
    const response = await authApi.register(payload);
    const createdUser = response.data!.user;
    setUser(createdUser);
    return createdUser;
  };

  const login = async (payload: LoginPayload): Promise<User> => {
    const response = await authApi.login(payload);
    const loggedInUser = response.data!.user;
    setUser(loggedInUser);
    return loggedInUser;
  };

  const logout = async (): Promise<void> => {
    await authApi.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        demoMode,
        login,
        register,
        logout,
        refreshProfile,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
