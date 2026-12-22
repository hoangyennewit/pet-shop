"use client";

import { registerSchema } from "@pet-shop/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { authApi } from "@/lib/api/endpoints";
import { errorMessage, fieldErrorsFromApi, fieldErrorsFromZod, type FieldErrors } from "@/lib/errors";
import { saveOtpPending } from "@/lib/otp-pending";
import { AuthCard } from "./AuthCard";
import { PasswordRules } from "./PasswordRules";

export function RegisterForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const phone = String(fd.get("phone") ?? "").trim();
    const parsed = registerSchema.safeParse({
      fullName: fd.get("fullName"),
      email: fd.get("email"),
      phone: phone || undefined,
      password: fd.get("password"),
    });
    const fe: FieldErrors = parsed.success ? {} : fieldErrorsFromZod(parsed.error.issues);
    if (fd.get("password") !== fd.get("confirm")) fe.confirm = "Mật khẩu nhập lại không khớp";
    if (!parsed.success || fe.confirm) {
      setErrors(fe);
      return;
    }
    setErrors({});
    setFormError(null);
    setBusy(true);
    try {
      const res = await authApi.register(parsed.data);
      saveOtpPending(res.email, res.resendAfter);
      router.push("/verify-otp");
    } catch (err) {
      const apiFields = fieldErrorsFromApi(err);
      if (Object.keys(apiFields).length) setErrors(apiFields);
      else setFormError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Tạo tài khoản"
      subtitle="Chúng tôi sẽ gửi mã OTP qua email để xác thực tài khoản."
      footer={
        <>
          Đã có tài khoản?{" "}
          <Link href="/login" className="font-semibold text-brand hover:underline">
            Đăng nhập
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <Alert>{formError}</Alert>}
        <Input label="Họ và tên" name="fullName" autoComplete="name" required error={errors.fullName} />
        <Input label="Email" name="email" type="email" autoComplete="email" required error={errors.email} />
        <Input label="Số điện thoại (không bắt buộc)" name="phone" type="tel" autoComplete="tel" placeholder="0912345678" error={errors.phone} />
        <div>
          <Input
            label="Mật khẩu"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
          />
          <PasswordRules password={password} />
        </div>
        <Input label="Nhập lại mật khẩu" name="confirm" type="password" autoComplete="new-password" required error={errors.confirm} />
        <Button type="submit" size="lg" loading={busy} className="w-full">
          Đăng ký và nhận mã OTP
        </Button>
      </form>
    </AuthCard>
  );
}
