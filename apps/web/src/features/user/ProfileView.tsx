"use client";

import { changePasswordSchema, updateProfileSchema } from "@pet-shop/shared";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordRules } from "@/features/auth/PasswordRules";
import { useAuth } from "@/features/auth/AuthProvider";
import { userApi } from "@/lib/api/endpoints";
import { errorMessage, fieldErrorsFromApi, fieldErrorsFromZod, type FieldErrors } from "@/lib/errors";
import { useRouter } from "next/navigation";

export function ProfileView() {
  const { user, setUser, logout } = useAuth();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const [pwErrors, setPwErrors] = useState<FieldErrors>({});
  const [pwMsg, setPwMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [pwBusy, setPwBusy] = useState(false);
  const [newPw, setNewPw] = useState("");

  if (!user) return null;

  async function saveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const phone = String(fd.get("phone") ?? "").trim();
    const parsed = updateProfileSchema.safeParse({ fullName: fd.get("fullName"), phone: phone || null });
    if (!parsed.success) return setErrors(fieldErrorsFromZod(parsed.error.issues));
    setErrors({});
    setBusy(true);
    setMsg(null);
    try {
      setUser(await userApi.update(parsed.data));
      setEditing(false);
      setMsg({ tone: "success", text: "Đã cập nhật thông tin." });
    } catch (err) {
      const fe = fieldErrorsFromApi(err);
      if (Object.keys(fe).length) setErrors(fe);
      else setMsg({ tone: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const parsed = changePasswordSchema.safeParse({ currentPassword: fd.get("currentPassword"), newPassword: fd.get("newPassword") });
    const fe: FieldErrors = parsed.success ? {} : fieldErrorsFromZod(parsed.error.issues);
    if (fd.get("newPassword") !== fd.get("confirm")) fe.confirm = "Mật khẩu nhập lại không khớp";
    if (!parsed.success || fe.confirm) return setPwErrors(fe);
    setPwErrors({});
    setPwBusy(true);
    setPwMsg(null);
    try {
      await userApi.changePassword(parsed.data);
      form.reset();
      setNewPw("");
      setPwMsg({ tone: "success", text: "Đã đổi mật khẩu. Vui lòng đăng nhập lại." });
      // Server thu hồi mọi refresh token cũ nên phiên hiện tại sẽ không tự gia hạn được nữa.
      setTimeout(async () => {
        await logout();
        router.push("/login");
      }, 1500);
    } catch (err) {
      const f = fieldErrorsFromApi(err);
      if (Object.keys(f).length) setPwErrors(f);
      else setPwMsg({ tone: "error", text: errorMessage(err) });
    } finally {
      setPwBusy(false);
    }
  }

  const row = "flex items-center justify-between border-b border-neutral-200 py-3 text-sm";

  return (
    <div className="space-y-8">
      <section>
        <h1 className="border-b border-neutral-300 pb-3 text-xl font-bold">Thông tin cá nhân</h1>
        <div className="mx-auto mt-6 max-w-md">
          {msg && <Alert tone={msg.tone} className="mb-4">{msg.text}</Alert>}
          {editing ? (
            <form onSubmit={saveProfile} noValidate className="space-y-4">
              <Input label="Họ và tên" name="fullName" defaultValue={user.fullName} required error={errors.fullName} />
              <Input label="Số điện thoại" name="phone" type="tel" defaultValue={user.phone ?? ""} placeholder="0912345678" error={errors.phone} />
              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={() => { setEditing(false); setErrors({}); }}>Hủy</Button>
                <Button type="submit" loading={busy}>Lưu thay đổi</Button>
              </div>
            </form>
          ) : (
            <>
              <dl>
                <div className={row}><dt className="text-neutral-500">Họ và tên</dt><dd className="font-semibold">{user.fullName}</dd></div>
                <div className={row}><dt className="text-neutral-500">Số điện thoại</dt><dd className="font-semibold">{user.phone ?? "Chưa cập nhật"}</dd></div>
                <div className={row}><dt className="text-neutral-500">Email</dt><dd className="font-semibold">{user.email}</dd></div>
              </dl>
              <div className="mt-6 flex justify-center">
                <Button variant="soft" onClick={() => { setEditing(true); setMsg(null); }}>Chỉnh sửa thông tin</Button>
              </div>
            </>
          )}
        </div>
      </section>

      <section>
        <h2 className="border-b border-neutral-300 pb-3 text-xl font-bold">Đổi mật khẩu</h2>
        <form onSubmit={changePassword} noValidate className="mx-auto mt-6 max-w-md space-y-4">
          {pwMsg && <Alert tone={pwMsg.tone}>{pwMsg.text}</Alert>}
          <Input label="Mật khẩu hiện tại" name="currentPassword" type="password" autoComplete="current-password" required error={pwErrors.currentPassword} />
          <div>
            <Input label="Mật khẩu mới" name="newPassword" type="password" autoComplete="new-password" required value={newPw} onChange={(e) => setNewPw(e.target.value)} error={pwErrors.newPassword} />
            <PasswordRules password={newPw} />
          </div>
          <Input label="Nhập lại mật khẩu mới" name="confirm" type="password" autoComplete="new-password" required error={pwErrors.confirm} />
          <div className="flex justify-end">
            <Button type="submit" loading={pwBusy}>Đổi mật khẩu</Button>
          </div>
        </form>
      </section>
    </div>
  );
}
