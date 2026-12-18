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
  login: (email: string, password: string) => LoginResult;
  setUser: (user: AuthUser) => void;
  logout: () => void;
}

const STORAGE_KEY = "pawjoy_auth_user";
const AUTH_CHANGE_EVENT = "pawjoy-auth-change";

const DEMO_ACCOUNTS: (AuthUser & { password: string })[] = [
  {
    id: "usr-customer-1",
    fullName: "Huy Đông",
    email: "user@pawjoy.vn",
    phone: "012322423432",
    role: "CUSTOMER",
    password: "123456",
  },
  {
    id: "usr-admin-1",
    fullName: "Quản trị viên PawJoy",
    email: "admin@pawjoy.vn",
    phone: "0900000001",
    role: "ADMIN",
    password: "admin123",
  },
];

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

  const login = (email: string, password: string): LoginResult => {
    const normalized = email.trim().toLowerCase();
    const matched = DEMO_ACCOUNTS.find(
      (acc) => acc.email.toLowerCase() === normalized && acc.password === password,
    );

    if (!matched) {
      return {
        ok: false,
        message: "Email hoặc mật khẩu không đúng. Vui lòng thử lại.",
      };
    }

    const sessionUser: AuthUser = {
      id: matched.id,
      fullName: matched.fullName,
      email: matched.email,
      phone: matched.phone,
      role: matched.role,
    };

    setUser(sessionUser);

    return { ok: true, role: sessionUser.role };
  };

  const setUser = (sessionUser: AuthUser) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionUser));
      window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
    } catch {
      // Ignore storage error
    }
  };

  const logout = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
    } catch {
      // Ignore storage error
    }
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
