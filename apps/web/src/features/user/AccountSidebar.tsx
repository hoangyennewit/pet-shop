"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/AuthProvider";

const ITEMS = [
  { label: "Thông tin cá nhân", icon: "👤", href: "/account/profile" },
  { label: "Đơn hàng của tôi", icon: "📋", href: "/account/orders" },
  { label: "Thông báo", icon: "🔔", href: "/account/notifications" },
  { label: "Quản lý địa chỉ", icon: "📍", href: "/account/addresses" },
];

export function AccountSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const row = "flex w-full items-center justify-between rounded-md px-3 py-2";

  return (
    <aside>
      <div className="rounded-2xl bg-brand-soft p-6 text-center text-white">
        <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-white/30 text-3xl font-bold" aria-hidden="true">
          {user?.fullName.trim().charAt(0).toUpperCase()}
        </div>
        <p className="mt-3 text-lg font-bold">{user?.fullName}</p>
        <p className="text-sm">{user?.phone ?? user?.email}</p>
      </div>
      <nav aria-label="Tài khoản" className="mt-3 space-y-1">
        {ITEMS.map((i) =>
          i.href ? (
            <Link
              key={i.label}
              href={i.href}
              aria-current={pathname.startsWith(i.href) ? "page" : undefined}
              className={`${row} ${pathname.startsWith(i.href) ? "bg-neutral-200 font-semibold" : "hover:bg-neutral-100"}`}
            >
              <span><span aria-hidden="true">{i.icon}</span> {i.label}</span>
              <span aria-hidden="true">›</span>
            </Link>
          ) : (
            <span key={i.label} aria-disabled="true" className={`${row} cursor-not-allowed text-neutral-400`} title="Sắp ra mắt">
              <span><span aria-hidden="true">{i.icon}</span> {i.label}</span>
              <span aria-hidden="true">›</span>
            </span>
          ),
        )}
        {user?.role === "admin" && (
          <Link href="/admin" className={`${row} font-semibold text-brand hover:bg-brand-tint`}>
            <span><span aria-hidden="true">🛠</span> Trang quản trị</span>
            <span aria-hidden="true">›</span>
          </Link>
        )}
        <button
          type="button"
          className={`${row} hover:bg-neutral-100`}
          onClick={async () => {
            await logout();
            router.push("/login");
          }}
        >
          <span><span aria-hidden="true">↩️</span> Đăng xuất</span>
          <span aria-hidden="true">›</span>
        </button>
      </nav>
    </aside>
  );
}
