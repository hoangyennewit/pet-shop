// Email đang chờ xác thực OTP: lưu sessionStorage (không đưa email lên URL). Không lưu mật khẩu/OTP.
const KEY = "pj_otp_pending";
const listeners = new Set<() => void>();

export type OtpPending = { email: string; resendAt: number };

export function subscribeOtpPending(cb: () => void) {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}

export function readOtpPendingRaw(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function parseOtpPending(raw: string | null): OtpPending | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<OtpPending>;
    return typeof v.email === "string" && typeof v.resendAt === "number" ? { email: v.email, resendAt: v.resendAt } : null;
  } catch {
    return null;
  }
}

export function saveOtpPending(email: string, resendAfterSeconds: number) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ email, resendAt: Date.now() + resendAfterSeconds * 1000 }));
  } catch {
    /* bỏ qua */
  }
  listeners.forEach((l) => l());
}

export function clearOtpPending() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* bỏ qua */
  }
  listeners.forEach((l) => l());
}
