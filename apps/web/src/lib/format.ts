const TZ = "Asia/Ho_Chi_Minh";

export function formatVND(value: number): string {
  return new Intl.NumberFormat("vi-VN").format(value) + "đ";
}

const dateFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });

/** dd/mm/yyyy theo múi giờ Việt Nam (ổn định giữa server và client). */
export function formatDate(iso: string): string {
  return dateFmt.format(new Date(iso));
}

/** hh:mm dd/mm/yyyy */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${timeFmt.format(d)} ${dateFmt.format(d)}`;
}

/** Chỉ cho phép đường dẫn nội bộ để tránh open-redirect qua ?next=. */
export function safeNextPath(next: string | null | undefined, fallback = "/"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (/^\/(login|register|verify-otp)(\/|\?|$)/.test(next)) return fallback;
  return next;
}
