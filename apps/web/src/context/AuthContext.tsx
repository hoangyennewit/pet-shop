"use client";

import type {
  AuthResponse,
  UserDto,
} from "@pet-shop/shared";

import {
  useAuth as useCanonicalAuth,
} from "@/features/auth/AuthProvider";

export { AuthProvider } from "@/features/auth/AuthProvider";

export type UserRole =
  | "CUSTOMER"
  | "STAFF"
  | "ADMIN";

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

  login: (
    email: string,
    password: string,
  ) => Promise<LoginResult>;

  setUser: (user: AuthUser) => void;

  acceptSession: (
    response: AuthResponse,
  ) => AuthUser | null;

  restoreSession: () => Promise<void>;

  logout: () => Promise<void>;
}

/**
 * Chuyển role shared chữ thường sang role HEAD chữ hoa.
 */
function toLegacyRole(role: string): UserRole | null {
  switch (role.toLowerCase()) {
    case "customer":
      return "CUSTOMER";

    case "staff":
      return "STAFF";

    case "admin":
      return "ADMIN";

    default:
      return null;
  }
}

function toLegacyUser(
  user: UserDto | null,
): AuthUser | null {
  if (!user) return null;

  const role = toLegacyRole(user.role);

  if (!role) return null;

  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone ?? undefined,
    emailVerified: user.emailVerified,
    role,
  };
}

function responseMessage(
  error: unknown,
  fallback: string,
): string {
  if (error instanceof Error) {
    return error.message || fallback;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error
  ) {
    const message = error.message;

    if (typeof message === "string") {
      return message;
    }

    if (
      Array.isArray(message) &&
      message.every(
        (item) => typeof item === "string",
      )
    ) {
      return message.join(", ");
    }
  }

  return fallback;
}

export function useAuth(): AuthContextValue {
  const auth = useCanonicalAuth();

  return {
    user: toLegacyUser(auth.user),

    hydrated: auth.hydrated,

    login: async (
      email,
      password,
    ): Promise<LoginResult> => {
      try {
        const user = await auth.login({
          email,
          password,
        });

        const role = toLegacyRole(user.role);

        if (!role) {
          return {
            ok: false,
            message: "Vai trò tài khoản không hợp lệ.",
          };
        }

        return {
          ok: true,
          role,
        };
      } catch (error) {
        return {
          ok: false,
          message: responseMessage(
            error,
            "Không thể đăng nhập. Vui lòng thử lại.",
          ),
        };
      }
    },

    setUser: (user) => {
      if (
        auth.user &&
        auth.user.id === user.id
      ) {
        auth.setUser({
          ...auth.user,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone ?? auth.user.phone,
          emailVerified:
            user.emailVerified ??
            auth.user.emailVerified,
        });

        return;
      }

      // Hỗ trợ luồng cũ chỉ nhận user sau xác thực.
      // Phải xác minh phiên qua refresh cookie.
      void auth.restoreSession().catch(() => {});
    },

    acceptSession: (response) => {
      return toLegacyUser(
        auth.acceptSession(response),
      );
    },

    restoreSession: auth.restoreSession,

    logout: auth.logout,
  };
}