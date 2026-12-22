"use client";

import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { loginSchema, type AuthResponse } from "@pet-shop/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { authApi } from "@/lib/api/endpoints";
import {
  errorMessage,
  fieldErrorsFromZod,
  isApiError,
  type FieldErrors,
} from "@/lib/errors";
import { safeNextPath } from "@/lib/format";
import { saveOtpPending } from "@/lib/otp-pending";

import { AuthCard } from "./AuthCard";
import { useAuth } from "./AuthProvider";

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? "";

type Busy = "password" | "google" | null;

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

/** Google phải tạo cùng một Session như login/verifyOtp (không tin user-only). */
function assertGoogleSession(response: AuthResponse): void {
  if (
    !response ||
    typeof response.accessToken !== "string" ||
    !response.accessToken ||
    !response.user ||
    typeof response.user.id !== "string" ||
    typeof response.user.fullName !== "string" ||
    typeof response.user.email !== "string" ||
    !["customer", "staff", "admin"].includes(response.user.role)
  ) {
    throw new Error(
      "API Google chưa trả về phiên đăng nhập hợp lệ. Cần AuthResponse và refresh cookie.",
    );
  }
}

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const { login, acceptSession } = useAuth();
  const continuation = next ? safeNextPath(next, "") : "";

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<Busy>(null);

  // Khóa tức thời để callback Google và submit mật khẩu không tạo hai session.
  const pending = useRef(false);
  const begin = (mode: Exclude<Busy, null>) => {
    if (pending.current) return false;
    pending.current = true;
    setBusy(mode);
    setFormError(null);
    return true;
  };
  const finish = () => {
    pending.current = false;
    setBusy(null);
  };

  const redirectAfterLogin = (role: string) => {
    router.replace(
      safeNextPath(next, role === "admin" ? "/admin" : "/shop"),
    );
  };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;

    setFormError(null);
    const fd = new FormData(event.currentTarget);
    const parsed = loginSchema.safeParse({
      email: fd.get("email"),
      password: fd.get("password"),
    });

    if (!parsed.success) {
      const fe = fieldErrorsFromZod(parsed.error.issues);
      if (fe.password) fe.password = "Vui lòng nhập mật khẩu hợp lệ";
      setErrors(fe);
      return;
    }

    setErrors({});
    if (!begin("password")) return;

    try {
      const user = await login(parsed.data);
      redirectAfterLogin(user.role);
    } catch (err) {
      if (isApiError(err, "EMAIL_NOT_VERIFIED")) {
        // Chưa xác thực email: giữ nghiệp vụ resend/verify OTP của Incoming.
        const resend = await authApi
          .resendOtp({ email: parsed.data.email })
          .catch(() => null);
        try {
          saveOtpPending(parsed.data.email, resend?.resendAfter ?? 0);
        } catch {
          setFormError("Không thể lưu thông tin xác thực OTP. Vui lòng thử lại.");
          finish();
          return;
        }

        router.push(
          continuation
            ? `/verify-otp?next=${encodeURIComponent(continuation)}`
            : "/verify-otp",
        );
        return;
      }

      setFormError(errorMessage(err));
      finish();
    }
  }

  async function loginWithGoogle(idToken?: string) {
  if (pending.current) return;

  if (!idToken) {
    setFormError("Không nhận được token từ Google. Vui lòng thử lại.");
    return;
  }

  if (!begin("google")) return;

  setErrors({});

  try {
    console.log("[Google Login] Đã nhận credential");

    const session = await authApi.google(idToken);

    console.log("[Google Login] API đã phản hồi");

    assertGoogleSession(session);

    const user = acceptSession(session);

    console.log("[Google Login] Đã lưu phiên đăng nhập");

    redirectAfterLogin(user.role);
  } catch (err) {
    setFormError(
      errorMessage(err) ||
        "Không đăng nhập được bằng Google. Vui lòng thử lại.",
    );
  } finally {
    finish();
  }
}

  const inputClass =
    "h-full min-w-0 flex-1 bg-transparent text-base text-slate-800 outline-none placeholder:text-slate-400";
  const fieldClass =
    "flex h-[56px] items-center gap-3 rounded-[19px] border bg-[#fffdfa] px-4 text-slate-400 transition focus-within:border-brand focus-within:ring-2 focus-within:ring-orange-100";

  return (
    <AuthCard
      title="Chào mừng trở lại!"
      footer={
        <>
          Chưa có tài khoản?{" "}
          <Link
            href={continuation ? `/register?next=${encodeURIComponent(continuation)}` : "/register"}
            className="font-semibold text-brand hover:underline"
          >
            Đăng ký ngay
          </Link>
        </>
      }
    >
      <p className="mb-5 text-sm text-slate-500">
        Đăng nhập để tiếp tục chăm sóc Boss yêu nhé.
      </p>

      <form
        onSubmit={onSubmit}
        noValidate
        aria-busy={busy !== null}
        className="space-y-4"
      >
        {formError && <Alert>{formError}</Alert>}

        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-sm font-semibold text-slate-700"
          >
            Địa chỉ email
          </label>
          <div
            className={`${fieldClass} ${errors.email ? "border-red-500" : "border-slate-200"}`}
          >
            <MailIcon />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              disabled={busy !== null}
              placeholder="ban@example.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              className={inputClass}
            />
          </div>
          {errors.email && (
            <p id="login-email-error" className="mt-1.5 text-sm text-red-600">
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-1.5 block text-sm font-semibold text-slate-700"
          >
            Mật khẩu
          </label>
          <div
            className={`${fieldClass} ${errors.password ? "border-red-500" : "border-slate-200"}`}
          >
            <LockIcon />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              disabled={busy !== null}
              placeholder="Nhập mật khẩu của bạn"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "login-password-error" : undefined}
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              aria-pressed={showPassword}
              className="rounded p-1 hover:text-slate-600"
            >
              <EyeIcon visible={showPassword} />
            </button>
          </div>
          {errors.password && (
            <p id="login-password-error" className="mt-1.5 text-sm text-red-600">
              {errors.password}
            </p>
          )}
        </div>

        <p className="text-right text-sm">
          <Link
            href="/forgot-password"
            className="font-semibold text-brand hover:underline"
          >
            Quên mật khẩu?
          </Link>
        </p>

        <div className="flex justify-center pt-2">
          <Button
            type="submit"
            size="lg"
            loading={busy === "password"}
            disabled={busy !== null}
            className="w-full shadow-md"
          >
            Đăng nhập
          </Button>
        </div>
      </form>

      {GOOGLE_CLIENT_ID ? (
        <>
          <div className="my-6 flex items-center gap-3 text-sm font-medium text-slate-400">
            <span className="h-px flex-1 bg-slate-200" />
            <span className="whitespace-nowrap">Hoặc tiếp tục với</span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          <div
            className={`flex justify-center ${busy !== null ? "pointer-events-none opacity-60" : ""}`}
            aria-busy={busy === "google"}
          >
            <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
              <GoogleLogin
                onSuccess={({ credential }) => {
                  void loginWithGoogle(credential);
                }}
                onError={() => {
                  if (!pending.current) {
                    setFormError("Đăng nhập Google thất bại. Vui lòng thử lại.");
                  }
                }}
                text="signin_with"
                shape="pill"
                size="large"
              />
            </GoogleOAuthProvider>
          </div>

          {busy === "google" && (
            <p role="status" className="mt-3 text-center text-sm text-slate-500">
              Đang đăng nhập bằng Google...
            </p>
          )}
        </>
      ) : (
        <p className="mt-4 text-center text-xs text-slate-500">
          Đăng nhập Google chưa được cấu hình.
        </p>
      )}
    </AuthCard>
  );
}