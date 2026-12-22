"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Logo } from "@/components/ui/Logo";
import { useAuth } from "@/features/auth/AuthProvider";
import { NotificationBell } from "@/features/notification/NotificationBell";

const NAV: { label: string; icon: string; href: string | null; exact?: boolean }[] = [
  { label: "Tổng quan & Thống kê", icon: "🏠", href: "/admin", exact: true },
  { label: "Quản lý sản phẩm", icon: "📦", href: "/admin/products" },
  { label: "Quản lý danh mục", icon: "🗂", href: "/admin/categories" },
  { label: "Quản lý kho", icon: "🏬", href: null },
  { label: "Quản lý đơn hàng", icon: "🛒", href: "/admin/orders" },
  { label: "Quản lý khách hàng", icon: "👥", href: "/admin/customers" },
  { label: "Khuyến mãi & Đánh giá", icon: "🏷", href: null },
  { label: "Hệ thống", icon: "⚙️", href: null },
];

function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Quản trị" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible md:pb-0">
      {NAV.filter((n) => n.href).concat(NAV.filter((n) => !n.href)).map((n) => {
        const active = n.href ? (n.exact ? pathname === n.href : pathname.startsWith(n.href)) : false;
        const cls = "flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm";
        return n.href ? (
          <Link key={n.label} href={n.href} aria-current={active ? "page" : undefined} className={`${cls} ${active ? "bg-brand-tint font-bold text-brand" : "font-medium hover:bg-neutral-100"}`}>
            <span aria-hidden="true">{n.icon}</span> {n.label}
          </Link>
        ) : (
          <span key={n.label} aria-disabled="true" title="Sắp ra mắt" className={`${cls} hidden cursor-not-allowed text-neutral-400 md:flex`}>
            <span aria-hidden="true">{n.icon}</span> {n.label}
          </span>
        );
      })}
    </nav>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  return (
    <div className="min-h-screen bg-neutral-50 md:grid md:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="border-b border-neutral-200 bg-white md:border-r md:border-b-0">
        <div className="p-4 md:p-6">
          <Logo href="/admin" suffix="Admin" />
        </div>
        <Suspense fallback={<div className="h-12" />}>
          <AdminNav />
        </Suspense>
      </aside>
      <div className="min-w-0">
        <header className="flex items-center justify-end gap-3 border-b border-neutral-200 bg-white px-4 py-3 sm:px-6">
          <Link href="/shop" className="mr-auto text-sm font-semibold text-brand hover:underline">← Về cửa hàng</Link>
          <NotificationBell />
          <span className="text-sm font-semibold">{user?.fullName}</span>
          <button
            type="button"
            className="rounded-full border border-neutral-300 px-3 py-1.5 text-xs font-semibold hover:bg-neutral-100"
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
          >
            Đăng xuất
          </button>
        </header>
        <main className="p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
