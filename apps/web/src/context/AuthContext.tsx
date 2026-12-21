"use client";

import React, {
  createContext,
  useContext,
  useSyncExternalStore,
} from "react";

export type UserRole = "CUSTOMER" | "STAFF" | "ADMIN";

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  emailVerified?: boolean;
  role: UserRole;
}

interface LoginResult {
  ok: boolean;
  role?: UserRole;
  message?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  hydrated: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  setUser: (user: AuthUser) => void;
  logout: () => Promise<void>;
}

const STORAGE_KEY = "pawjoy_auth_user";
const AUTH_CHANGE_EVENT = "pawjoy-auth-change";
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

function isAuthUser(value: unknown): value is AuthUser {
  if (typeof value !== "object" || value === null) return false;
  const user = value as Record<string, unknown>;
  return (
    typeof user.id === "string" &&
    typeof user.fullName === "string" &&
    typeof user.email === "string" &&
    (user.role === "CUSTOMER" ||
      user.role === "STAFF" ||
      user.role === "ADMIN")
  );
}

function responseMessage(value: unknown, fallback: string): string {
  if (typeof value !== "object" || value === null || !("message" in value)) {
    return fallback;
  }
  const message = value.message;
  if (typeof message === "string") return message;
  if (Array.isArray(message) && message.every((item) => typeof item === "string")) {
    return message.join(", ");
  }
  return fallback;
}

function subscribeAuth(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(AUTH_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(AUTH_CHANGE_EVENT, callback);
  };
}

function getRawSnapshot(): string | null {
  try {
    if (!document.cookie.split("; ").some((cookie) => cookie.startsWith("has_session="))) {
      return null;
    }
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function getServerSnapshot(): string | null {
  return null;
}

function subscribeHydrated() {
  return () => {};
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const rawUser = useSyncExternalStore(
    subscribeAuth,
    getRawSnapshot,
    getServerSnapshot,
  );
  const hydrated = useSyncExternalStore(
    subscribeHydrated,
    () => true,
    () => false,
  );

  let user: AuthUser | null = null;
  if (rawUser) {
    try {
      const parsed = JSON.parse(rawUser) as AuthUser;
      if (
        parsed &&
        (parsed.role === "CUSTOMER" ||
          parsed.role === "STAFF" ||
          parsed.role === "ADMIN")
      ) {
        user = parsed;
      }
    } catch {
      user = null;
    }
  }

  const login = async (email: string, password: string): Promise<LoginResult> => {
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        return {
          ok: false,
          message: responseMessage(data, "Email hoặc mật khẩu không đúng."),
        };
      }

      const user =
        typeof data === "object" && data !== null && "user" in data
          ? data.user
          : null;
      if (!isAuthUser(user)) {
        return { ok: false, message: "Không nhận được thông tin tài khoản." };
      }

      setUser(user);
      return { ok: true, role: user.role };
    } catch {
      return { ok: false, message: "Không kết nối được máy chủ. Vui lòng thử lại." };
    }
  };

  const setUser = (sessionUser: AuthUser) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionUser));
      window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
    } catch {
      // Ignore storage error
    }
  };

  const logout = async () => {
    const response = await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    if (!response.ok) {
      const data: unknown = await response.json().catch(() => null);
      throw new Error(responseMessage(data, "Không thể đăng xuất. Vui lòng thử lại."));
    }
    window.localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  };

  return (
    <AuthContext.Provider value={{ user, hydrated, login, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
