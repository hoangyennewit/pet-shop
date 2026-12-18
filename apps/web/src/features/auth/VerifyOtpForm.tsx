"use client";

import { emailSchema, otpSchema } from "@pet-shop/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { authApi } from "@/lib/api/endpoints";
import { errorMessage, isApiError } from "@/lib/errors";
import { clearOtpPending, parseOtpPending, readOtpPendingRaw, saveOtpPending, subscribeOtpPending } from "@/lib/otp-pending";
import { AuthCard } from "./AuthCard";
import { useAuth } from "./AuthProvider";
import { OtpInput } from "./OtpInput";

export function VerifyOtpForm() {
  const router = useRouter();
  const { verifyOtp } = useAuth();
  const raw = useSyncExternalStore(subscribeOtpPending, readOtpPendingRaw, () => null);
  const pending = useMemo(() => parseOtpPending(raw), [raw]);
  const [manualEmail, setManualEmail] = useState("");
  const [emailError, setEmailError] = useState<string | undefined>();
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [now, setNow] = useState(0);

  const email = pending?.email ?? "";
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  const remaining = pending && now ? Math.max(0, Math.ceil((pending.resendAt - now) / 1000)) : 0;

  async function submit(code: string) {
    if (busy) return;
    const target = email || manualEmail;
    const e = emailSchema.safeParse(target);
    if (!e.success) return setEmailError("Email không hợp lệ");
    setEmailError(undefined);
    if (!otpSchema.safeParse(code).success) return setError("Mã OTP gồm 6 chữ số");
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await verifyOtp({ email: e.data, otp: code });
      clearOtpPending();
      router.replace("/shop");
    } catch (err) {
      setError(errorMessage(err));
      if (isApiError(err, "OTP_INVALID")) setOtp("");
      setBusy(false);
    }
  }

  async function resend() {
    const target = email || manualEmail;
    const e = emailSchema.safeParse(target);
    if (!e.success) return setEmailError("Email không hợp lệ");
    setEmailError(undefined);
    setResending(true);
    setError(null);
    try {
      const res = await authApi.resendOtp({ email: e.data });
      saveOtpPending(e.data, res.resendAfter);
      setOtp("");
      setInfo("Nếu email hợp lệ, mã OTP mới đã được gửi. Vui lòng kiểm tra hộp thư (kể cả thư rác).");
    } catch (err) {
      if (isApiError(err, "OTP_RESEND_TOO_SOON")) {
        const retry = (err.details as { retryAfter?: number } | undefined)?.retryAfter;
        if (typeof retry === "number") saveOtpPending(e.data, retry);
      }
      setError(errorMessage(err));
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthCard
      title="Xác thực email"
      subtitle={
        email ? (
          <>
            Nhập mã 6 số đã gửi tới <strong className="text-foreground">{email}</strong>. Mã có hiệu lực 10 phút.
          </>
        ) : (
          "Nhập email đăng ký và mã OTP 6 số."
        )
      }
      footer={
        <Link href="/login" className="font-semibold text-brand hover:underline">
          Quay lại đăng nhập
        </Link>
      }
    >
      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          void submit(otp);
        }}
        className="space-y-5"
      >
        {error && <Alert>{error}</Alert>}
        {info && <Alert tone="success">{info}</Alert>}
        {!email && <Input label="Email" type="email" autoComplete="email" value={manualEmail} onChange={(e) => setManualEmail(e.target.value)} error={emailError} />}
        <OtpInput
          value={otp}
          invalid={!!error}
          disabled={busy}
          onChange={(v) => {
            setOtp(v);
            if (v.length === 6 && email) void submit(v);
          }}
        />
        <Button type="submit" size="lg" loading={busy} disabled={otp.length !== 6} className="w-full">
          Xác thực
        </Button>
        <p className="text-center text-sm text-neutral-600">
          Không nhận được mã?{" "}
          <button
            type="button"
            onClick={resend}
            disabled={resending || remaining > 0}
            className="font-semibold text-brand hover:underline disabled:cursor-not-allowed disabled:text-neutral-400 disabled:no-underline"
          >
            {remaining > 0 ? `Gửi lại sau ${remaining}s` : resending ? "Đang gửi..." : "Gửi lại mã"}
          </button>
        </p>
      </form>
    </AuthCard>
  );
}
