"use client";

import { emailSchema, forgotPasswordSchema, resetPasswordSchema } from "@pet-shop/shared";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { authApi } from "@/lib/api/endpoints";
import { errorMessage, fieldErrorsFromZod, isApiError, type FieldErrors } from "@/lib/errors";
import { AuthCard } from "./AuthCard";
import { OtpInput } from "./OtpInput";
import { PasswordRules } from "./PasswordRules";

type Step = "email" | "reset" | "done";

/** Quên mật khẩu: nhập email → nhận OTP qua email → nhập OTP + mật khẩu mới. */
export function ForgotPasswordForm() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  const remaining = now ? Math.max(0, Math.ceil((resendAt - now) / 1000)) : 0;

  async function requestCode(e?: FormEvent<HTMLFormElement>) {
    e?.preventDefault();
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) return setErrors(fieldErrorsFromZod(parsed.error.issues));
    setErrors({});
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const res = await authApi.forgotPassword(parsed.data);
      setEmail(parsed.data.email);
      setResendAt(Date.now() + res.resendAfter * 1000);
      setStep("reset");
      setInfo("Nếu email đã đăng ký, mã OTP đã được gửi. Vui lòng kiểm tra hộp thư (kể cả thư rác).");
    } catch (err) {
      if (isApiError(err, "OTP_RESEND_TOO_SOON")) {
        const retry = (err.details as { retryAfter?: number } | undefined)?.retryAfter ?? 60;
        setResendAt(Date.now() + retry * 1000);
        setStep("reset");
      }
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function reset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = resetPasswordSchema.safeParse({ email, otp, newPassword: password });
    if (!parsed.success) {
      const fe = fieldErrorsFromZod(parsed.error.issues);
      if (fe.otp) fe.otp = "Vui lòng nhập đủ mã OTP 6 số";
      setErrors(fe);
      return;
    }
    setErrors({});
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await authApi.resetPassword(parsed.data);
      setStep("done");
    } catch (err) {
      setError(errorMessage(err));
      if (isApiError(err, "OTP_INVALID")) setOtp("");
    } finally {
      setBusy(false);
    }
  }

  if (step === "done") {
    return (
      <AuthCard title="Đặt lại mật khẩu thành công" subtitle="Mật khẩu mới đã có hiệu lực. Các thiết bị đang đăng nhập đã bị đăng xuất.">
        <ButtonLink href="/login" size="lg" className="w-full">
          Đăng nhập
        </ButtonLink>
      </AuthCard>
    );
  }

  const footer = (
    <Link href="/login" className="font-semibold text-brand hover:underline">
      Quay lại đăng nhập
    </Link>
  );

  if (step === "email") {
    return (
      <AuthCard title="Quên mật khẩu" subtitle="Nhập email đã đăng ký, chúng tôi sẽ gửi mã OTP để đặt lại mật khẩu." footer={footer}>
        <form onSubmit={requestCode} noValidate className="space-y-4">
          {error && <Alert>{error}</Alert>}
          <Input label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
          <Button type="submit" size="lg" loading={busy} className="w-full">
            Gửi mã xác nhận
          </Button>
        </form>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Đặt lại mật khẩu"
      subtitle={
        <>
          Nhập mã 6 số đã gửi tới <strong className="text-foreground">{email}</strong> và mật khẩu mới.
        </>
      }
      footer={footer}
    >
      <form onSubmit={reset} noValidate className="space-y-5">
        {error && <Alert>{error}</Alert>}
        {info && <Alert tone="success">{info}</Alert>}
        <div>
          <OtpInput value={otp} onChange={setOtp} invalid={!!errors.otp || !!error} disabled={busy} />
          {errors.otp && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.otp}
            </p>
          )}
        </div>
        <div>
          <Input
            label="Mật khẩu mới"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.newPassword}
          />
          <PasswordRules password={password} />
        </div>
        <Button type="submit" size="lg" loading={busy} className="w-full">
          Đặt lại mật khẩu
        </Button>
        <p className="text-center text-sm text-neutral-600">
          Không nhận được mã?{" "}
          <button
            type="button"
            onClick={() => void requestCode()}
            disabled={busy || remaining > 0 || !emailSchema.safeParse(email).success}
            className="font-semibold text-brand hover:underline disabled:cursor-not-allowed disabled:text-neutral-400 disabled:no-underline"
          >
            {remaining > 0 ? `Gửi lại sau ${remaining}s` : "Gửi lại mã"}
          </button>
        </p>
      </form>
    </AuthCard>
  );
}
