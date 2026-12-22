"use client";

import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth, type AuthUser } from "@/context/AuthContext";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

type AuthMode = "login";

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

function MailIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5 shrink-0"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="m4.5 7 7.5 5.5L19.5 7" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5 shrink-0"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <rect x="4.5" y="10" width="15" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function EyeIcon({ visible }: { visible: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
      {visible && <path d="m4 4 16 16" />}
    </svg>
  );
}

function LoginForm() {
  const router = useRouter();
  const { setUser, login } = useAuth();
  const [mode, setMode] = useState<AuthMode>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [googleError, setGoogleError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isLogin = mode === "login";

  const loginWithPassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setGoogleError("");
    setSubmitting(true);
    const result = await login(email, password);
    setSubmitting(false);
    if (!result.ok) {
      setGoogleError(result.message ?? "Đăng nhập thất bại. Vui lòng thử lại.");
      return;
    }
    router.replace(
      result.role === "ADMIN" ? "/admin/products" : result.role === "STAFF" ? "/staff" : "/",
    );
  };

  const loginWithGoogle = async (idToken?: string) => {
    if (!idToken) {
      setGoogleError("Không nhận được token từ Google. Vui lòng thử lại.");
      return;
    }

    setGoogleError("");
    try {
      // Đổi lại đường dẫn và tên field cho khớp controller/DTO của BE
      const res = await fetch(`${API_URL}/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ idToken }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setGoogleError(
          typeof data?.message === "string"
            ? data.message
            : "Không đăng nhập được bằng Google. Vui lòng thử lại.",
        );
        return;
      }

      const data: unknown = await res.json();
      if (
        typeof data !== "object" ||
        data === null ||
        !("user" in data) ||
        !isAuthUser(data.user)
      ) {
        setGoogleError("Không nhận được thông tin tài khoản sau khi đăng nhập.");
        return;
      }

      setUser(data.user);
      router.replace("/"); // trang sau khi đăng nhập
    } catch {
      setGoogleError("Không kết nối được máy chủ. Vui lòng thử lại.");
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f3f4f6] p-4 sm:p-8">
      <section className="w-full max-w-[626px] rounded-xl bg-white px-6 py-8 shadow-sm sm:px-[43px] sm:py-[34px]">
        <div className="mx-auto mb-8 grid w-full max-w-[456px] grid-cols-2 rounded-[20px] border border-orange-100 p-[7px] sm:mb-[32px]">
          <button
            type="button"
            onClick={() => setMode("login")}
            aria-pressed={isLogin}
            className={`h-12 rounded-[14px] text-base font-semibold transition-colors ${
              isLogin
                ? "bg-[#ff7013] text-white shadow-sm"
                : "text-slate-600 hover:bg-orange-50"
            }`}
          >
            Đăng nhập
          </button>
          <button
          >
            Đăng ký
          </button>
        </div>

        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h1 className="text-[27px] font-bold leading-tight tracking-[-0.04em] text-slate-900">
              {isLogin ? "Chào mừng trở lại!" : "Tạo tài khoản mới"}
            </h1>
            <p className="mt-1 text-[16px] leading-6 text-slate-500">
              {isLogin
                ? "Đăng nhập để tiếp tục chăm sóc Boss yêu nhé."
                : "Đăng ký để cùng chăm sóc Boss yêu nhé."}
            </p>
          </div>
        </div>

        <form className="space-y-[17px]" onSubmit={loginWithPassword}>
          {!isLogin && (
            <div>
              <label
                htmlFor="full-name"
                className="mb-1.5 block text-sm font-semibold text-slate-700"
              >
                Họ và tên
              </label>
              <input
                id="full-name"
                name="name"
                autoComplete="name"
                required
                placeholder="Tên của bạn"
                className="h-[55px] w-full rounded-[19px] border border-slate-200 bg-[#fffdfa] px-4 text-base text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#ff7013] focus:ring-2 focus:ring-orange-100"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-semibold text-slate-700"
            >
              Địa chỉ Email
            </label>
            <div className="flex h-[56px] items-center gap-3 rounded-[19px] border border-[#ff7013] bg-[#fffdfa] px-4 text-slate-400 shadow-[0_0_0_2px_rgba(255,112,19,0.12)] transition focus-within:ring-2 focus-within:ring-orange-100">
              <MailIcon />
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="ban@example.com"
                className="h-full min-w-0 flex-1 bg-transparent text-base text-slate-800 outline-none placeholder:text-slate-400"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-semibold text-slate-700"
            >
              Mật khẩu
            </label>
            <div className="flex h-[56px] items-center gap-3 rounded-[19px] border border-slate-200 bg-[#fffdfa] px-4 text-slate-400 transition focus-within:border-[#ff7013] focus-within:ring-2 focus-within:ring-orange-100">
              <LockIcon />
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={isLogin ? "current-password" : "new-password"}
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Nhập mật khẩu của bạn"
                className="h-full min-w-0 flex-1 bg-transparent text-base text-slate-800 outline-none placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                className="rounded p-0.5 hover:text-slate-600"
              >
                <EyeIcon visible={showPassword} />
              </button>
            </div>
          </div>

          {isLogin && (
            <div className="flex items-center justify-between gap-3 pt-0.5">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  className="h-[19px] w-[19px] accent-[#ff7013]"
                />
                Ghi nhớ đăng nhập
              </label>
              <button
                type="button"
                className="text-sm font-semibold text-[#f05a0a] hover:underline"
              >
                Quên mật khẩu?
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="h-[62px] w-full rounded-[19px] bg-[#ff7013] text-lg font-bold text-white shadow-[0_4px_8px_rgba(255,112,19,0.25)] transition hover:bg-[#f5660b] active:translate-y-px disabled:opacity-60"
          >
            {submitting ? "Đang đăng nhập..." : "Đăng nhập"}
          </button>
        </form>

        {isLogin && (
          <>
            <div className="my-[27px] flex items-center gap-3 text-sm font-medium text-slate-400">
              <span className="h-px flex-1 bg-slate-200" />
              <span className="whitespace-nowrap">Hoặc tiếp tục với</span>
              <span className="h-px flex-1 bg-slate-200" />
            </div>
            <div className="flex justify-center">
              <GoogleLogin
                onSuccess={({ credential }) => loginWithGoogle(credential)}
                onError={() =>
                  setGoogleError("Đăng nhập Google thất bại. Vui lòng thử lại.")
                }
                text="signin_with"
                shape="pill"
                size="large"
                width="300"
              />
            </div>
            {googleError && (
              <p role="alert" className="mt-3 text-center text-sm text-red-600">
                {googleError}
              </p>
            )}
          </>
        )}
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <GoogleOAuthProvider clientId={CLIENT_ID}>
      <LoginForm />
    </GoogleOAuthProvider>
  );
}