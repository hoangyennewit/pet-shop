"use client";

import type {
  AuthResponse,
  LoginInput,
  UserDto,
  VerifyOtpInput,
} from "@pet-shop/shared";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { api, authHooks } from "@/lib/api";
import { authApi } from "@/lib/api/endpoints";

type Status = "loading" | "authed" | "anon";

type AuthState = {
  user: UserDto | null;
  status: Status;
};

type AuthContextValue = AuthState & {
  hydrated: boolean;

  login: (input: LoginInput) => Promise<UserDto>;

  verifyOtp: (input: VerifyOtpInput) => Promise<UserDto>;

  acceptSession: (response: AuthResponse) => UserDto;

  restoreSession: () => Promise<void>;

  logout: () => Promise<void>;

  setUser: (user: UserDto) => void;
};

const AUTH_SIGNAL_KEY = "pawjoy_auth_signal";

const AuthContext = createContext<AuthContextValue | null>(
  null,
);

/**
 * Đồng bộ sự kiện đăng nhập, đăng xuất giữa các tab.
 * Không lưu access token hoặc thông tin người dùng.
 */
function notifyTabs(action: "session" | "logout") {
  try {
    window.localStorage.setItem(
      AUTH_SIGNAL_KEY,
      `${action}:${Date.now()}:${Math.random()}`,
    );
  } catch {
    // Không ảnh hưởng phiên hiện tại nếu storage bị chặn.
  }
}

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [state, setState] = useState<AuthState>({
    user: null,
    status: "loading",
  });

  const ignoreSession = useRef(false);

  const acceptSession = useCallback(
    (response: AuthResponse): UserDto => {
      ignoreSession.current = false;

      api.setToken(response.accessToken);

      setState({
        user: response.user,
        status: "authed",
      });

      notifyTabs("session");

      return response.user;
    },
    [],
  );

  const restoreSession = useCallback(async (): Promise<void> => {
    ignoreSession.current = false;

    try {
      await api.refresh();
    } catch (error) {
      setState((current) =>
        current.status === "loading"
          ? { user: null, status: "anon" }
          : current,
      );

      throw error;
    }
  }, []);

  useEffect(() => {
    const onSession = (response: AuthResponse) => {
      // Không khôi phục phiên do refresh trả về muộn
      // sau khi người dùng đã đăng xuất.
      if (ignoreSession.current) {
        api.setToken(null);
        return;
      }

      api.setToken(response.accessToken);

      setState({
        user: response.user,
        status: "authed",
      });
    };

    const onAuthLost = () => {
      api.setToken(null);

      setState({
        user: null,
        status: "anon",
      });
    };

    authHooks.onSession = onSession;
    authHooks.onAuthLost = onAuthLost;

    // Dọn dữ liệu AuthContext cũ của HEAD.
    try {
      window.localStorage.removeItem("pawjoy_auth_user");
    } catch {
      // Ignore storage errors.
    }

    // Khôi phục phiên từ HttpOnly refresh cookie.
    void restoreSession().catch(() => {});

    const handleStorage = (event: StorageEvent) => {
      if (
        event.key !== AUTH_SIGNAL_KEY ||
        !event.newValue
      ) {
        return;
      }

      if (event.newValue.startsWith("logout:")) {
        ignoreSession.current = true;

        api.setToken(null);

        setState({
          user: null,
          status: "anon",
        });

        return;
      }

      if (event.newValue.startsWith("session:")) {
        api.setToken(null);

        setState({
          user: null,
          status: "loading",
        });

        void restoreSession().catch(() => {});
      }
    };

    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(
        "storage",
        handleStorage,
      );

      if (authHooks.onSession === onSession) {
        authHooks.onSession = undefined;
      }

      if (authHooks.onAuthLost === onAuthLost) {
        authHooks.onAuthLost = undefined;
      }
    };
  }, [restoreSession]);

  // ───────────── Đăng nhập ─────────────

  const login = useCallback(
    async (input: LoginInput): Promise<UserDto> => {
      const response = await authApi.login(input);

      return acceptSession(response);
    },
    [acceptSession],
  );

  // ───────────── Xác thực OTP ─────────────

  const verifyOtp = useCallback(
    async (input: VerifyOtpInput): Promise<UserDto> => {
      const response = await authApi.verifyOtp(input);

      return acceptSession(response);
    },
    [acceptSession],
  );

  // ───────────── Đăng xuất ─────────────

  const logout = useCallback(async (): Promise<void> => {
    ignoreSession.current = true;

    try {
      await authApi.logout();

      notifyTabs("logout");
    } finally {
      // Luôn xóa access token và phiên phía client.
      // Nếu API lỗi, exception vẫn được trả về cho UI.
      api.setToken(null);

      setState({
        user: null,
        status: "anon",
      });
    }
  }, []);

  // ───────────── Cập nhật thông tin người dùng ─────────────

  const setUser = useCallback((user: UserDto) => {
    setState((current) => {
      // Chỉ cập nhật thông tin của tài khoản đang xác thực.
      // Không dùng setUser để tạo phiên đăng nhập.
      if (
        current.status !== "authed" ||
        !current.user ||
        current.user.id !== user.id
      ) {
        return current;
      }

      return {
        ...current,
        user: {
          ...user,
          role: current.user.role,
        },
      };
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      hydrated: state.status !== "loading",
      login,
      verifyOtp,
      acceptSession,
      restoreSession,
      logout,
      setUser,
    }),
    [
      state,
      login,
      verifyOtp,
      acceptSession,
      restoreSession,
      logout,
      setUser,
    ],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth phải nằm trong AuthProvider",
    );
  }

  return context;
}