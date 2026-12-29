"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  getCurrentUser,
  loginUser,
  registerUser,
} from "@/features/auth/api";
import type {
  LoginFormValues,
  RegisterFormValues,
} from "@/features/auth/schemas";
import type { User } from "@/features/auth/types";
import { isSignInRejected } from "@/lib/api";
import { clearTokens, hasTokens } from "@/lib/token";

export type AuthContextValue = {
  user: User | null;
  isLoading: boolean;
  login: (values: LoginFormValues) => Promise<User>;
  register: (values: RegisterFormValues) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<User | null>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const authVersionRef = useRef(0);

  // Hydrate the current user from an existing token on first mount.
  useEffect(() => {
    let cancelled = false;
    const authVersion = authVersionRef.current;

    void (async () => {
      try {
        if (hasTokens()) {
          const currentUser = await getCurrentUser();
          if (!cancelled && authVersionRef.current === authVersion) {
            setUser(currentUser);
          }
        }
      } catch (error) {
        if (!cancelled && authVersionRef.current === authVersion) {
          // Only forget the sign-in when the server rejects it, not on a temporary failure.
          if (isSignInRejected(error)) clearTokens();
          setUser(null);
        }
      } finally {
        if (!cancelled && authVersionRef.current === authVersion) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (values: LoginFormValues) => {
    authVersionRef.current += 1;
    setIsLoading(true);

    try {
      await loginUser(values);
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      return currentUser;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async (values: RegisterFormValues) => {
    authVersionRef.current += 1;
    setIsLoading(true);

    try {
      const { user: newUser } = await registerUser(values);
      setUser(newUser);
      return newUser;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    authVersionRef.current += 1;
    clearTokens();
    setUser(null);
    setIsLoading(false);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      if (hasTokens()) {
        const currentUser = await getCurrentUser();
        setUser(currentUser);
        return currentUser;
      }
      return null;
    } catch {
      return null;
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isLoading, login, register, logout, refreshUser, setUser }),
    [user, isLoading, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
