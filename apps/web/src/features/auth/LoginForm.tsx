"use client";

import { loginSchema } from "@pet-shop/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { authApi } from "@/lib/api/endpoints";
import { errorMessage, fieldErrorsFromZod, isApiError, type FieldErrors } from "@/lib/errors";
import { safeNextPath } from "@/lib/format";
import { saveOtpPending } from "@/lib/otp-pending";
import { AuthCard } from "./AuthCard";
import { useAuth } from "./AuthProvider";
import { GoogleButton } from "./GoogleButton";

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const { login, loginGoogle } = useAuth();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const home = (role: string) => (role === "admin" ? "/admin" : role === "staff" ? "/staff" : "/shop");

  async function onGoogle(idToken: string) {
    setFormError(null);
    try {
      const user = await loginGoogle(idToken);
      router.replace(safeNextPath(next, home(user.role)));
    } catch (err) {
      setFormError(errorMessage(err));
    }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = loginSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
    if (!parsed.success) {
      const fe = fieldErrorsFromZod(parsed.error.issues);
      if (fe.password) fe.password = "Vui lòng nhập mật khẩu";
      setErrors(fe);
      return;
    }
    setErrors({});
    setFormError(null);
    setBusy(true);
    try {
      const user = await login(parsed.data);
      router.replace(safeNextPath(next, home(user.role)));
    } catch (err) {
      if (isApiError(err, "EMAIL_NOT_VERIFIED")) {
        // Chưa xác thực: gửi lại OTP rồi chuyển sang trang nhập mã.
        const resend = await authApi.resendOtp({ email: parsed.data.email }).catch(() => null);
        saveOtpPending(parsed.data.email, resend?.resendAfter ?? 0);
        router.push("/verify-otp");
        return;
      }
      setFormError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Đăng nhập"
      footer={
        <>
          Chưa có tài khoản?{" "}
          <Link href="/register" className="font-semibold text-brand hover:underline">
            Đăng ký ngay
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <Alert>{formError}</Alert>}
        <Input pill hideLabel label="Email" name="email" type="email" autoComplete="email" placeholder="Tên đăng nhập/ Email" error={errors.email} />
        <Input pill hideLabel label="Mật khẩu" name="password" type="password" autoComplete="current-password" placeholder="Mật khẩu" error={errors.password} />
        <p className="text-right text-sm">
          <Link href="/forgot-password" className="font-semibold text-brand hover:underline">
            Quên mật khẩu?
          </Link>
        </p>
        <div className="flex justify-center pt-2">
          <Button type="submit" size="lg" loading={busy} className="min-w-44 shadow-md">
            Đăng nhập
          </Button>
        </div>
      </form>
      <div className="mt-4">
        <GoogleButton onToken={onGoogle} />
      </div>
    </AuthCard>
  );
}
