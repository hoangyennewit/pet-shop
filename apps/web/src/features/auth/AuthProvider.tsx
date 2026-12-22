"use client";

import type { AuthResponse, LoginInput, UserDto, VerifyOtpInput } from "@pet-shop/shared";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, authHooks } from "@/lib/api";
import { authApi } from "@/lib/api/endpoints";

type Status = "loading" | "authed" | "anon";

type AuthContextValue = {
  user: UserDto | null;
  status: Status;
  login: (input: LoginInput) => Promise<UserDto>;
  verifyOtp: (input: VerifyOtpInput) => Promise<UserDto>;
  loginGoogle: (idToken: string) => Promise<UserDto>;
  logout: () => Promise<void>;
  setUser: (u: UserDto) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ user: UserDto | null; status: Status }>({ user: null, status: "loading" });

  useEffect(() => {
    authHooks.onSession = (a) => setState({ user: a.user, status: "authed" });
    authHooks.onAuthLost = () => setState({ user: null, status: "anon" });
    // Khôi phục phiên từ cookie refresh (access token chỉ nằm trong bộ nhớ).
    api.refresh().catch(() => setState((s) => (s.status === "loading" ? { user: null, status: "anon" } : s)));
    return () => {
      authHooks.onSession = undefined;
      authHooks.onAuthLost = undefined;
    };
  }, []);

  const accept = useCallback((a: AuthResponse) => {
    api.setToken(a.accessToken);
    setState({ user: a.user, status: "authed" });
    return a.user;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      login: async (input) => accept(await authApi.login(input)),
      verifyOtp: async (input) => accept(await authApi.verifyOtp(input)),
      loginGoogle: async (idToken) => accept(await authApi.google(idToken)),
      logout: async () => {
        try {
          await authApi.logout();
        } catch {
          /* vẫn đăng xuất phía client */
        }
        api.setToken(null);
        setState({ user: null, status: "anon" });
      },
      setUser: (user) => setState({ user, status: "authed" }),
    }),
    [state, accept],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth phải nằm trong AuthProvider");
  return ctx;
}
