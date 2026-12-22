"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";

import { Logo } from "@/components/ui/Logo";
import { useAuth } from "@/features/auth/AuthProvider";
import { NotificationBell } from "@/features/notification/NotificationBell";

const NAV: {
  label: string;
  icon: string;
  href: string;
  exact?: boolean;
}[] = [
  {
    label: "Tổng quan & Thống kê",
    icon: "🏠",
    href: "/admin",
    exact: true,
  },
  {
    label: "Quản lý sản phẩm",
    icon: "📦",
    href: "/admin/products",
  },
  {
    label: "Quản lý danh mục",
    icon: "📁",
    href: "/admin/categories",
  },
  { href: "/staff", label: "Nhắn tin tư vấn", icon: "💬" },
  {
    label: "Quản lý kho",
    icon: "🏬",
    href: "/admin/products#inventory",
  },
  {
    label: "Quản lý đơn hàng",
    icon: "🛒",
    href: "/admin/orders",
  },
  {
    label: "Quản lý khách hàng",
    icon: "👥",
    href: "/admin/customers",
  },
  {
    label: "Khuyến mãi & Đánh giá",
    icon: "🎟️",
    href: "/admin/products#promotions",
  },
  {
    label: "Hệ thống",
    icon: "⚙️",
    href: "/admin/products#settings",
  },
];

function AdminNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Quản trị"
      className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible md:pb-0"
    >
      {NAV.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : !item.href.includes("#") &&
            (
              pathname === item.href ||
              pathname.startsWith(`${item.href}/`)
            );

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
              active
                ? "bg-brand-tint font-bold text-brand"
                : "font-medium text-gray-700 hover:bg-neutral-100 hover:text-brand"
            }`}
          >
            <span aria-hidden="true">{item.icon}</span>

            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminShell({
  children,
}: {
  children: ReactNode;
}) {
  const { user, logout } = useAuth();
  const router = useRouter();

  const [logoutError, setLogoutError] = useState<string | null>(
    null,
  );

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setLogoutError(null);
    setIsLoggingOut(true);

    try {
      await logout();
      router.replace("/login");
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "Không thể đăng xuất.",
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  const initials =
    user?.fullName
      ?.trim()
      .split(/\s+/)
      .slice(-2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "AD";

  return (
    <div className="min-h-screen bg-neutral-50 text-gray-900 md:grid md:grid-cols-[260px_minmax(0,1fr)]">
      {/* Sidebar quản trị */}
      <aside className="border-b border-neutral-200 bg-white md:border-r md:border-b-0">
        <div className="p-4 md:p-6">
          <Logo href="/admin" suffix="Admin" />
        </div>

        <Suspense fallback={<div className="h-12" />}>
          <AdminNav />
        </Suspense>
      </aside>

      {/* Main content */}
      <div className="flex min-w-0 flex-col">
        {/* Admin header */}
        <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-end gap-3 border-b border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          <Link
            href="/shop"
            className="mr-auto text-sm font-semibold text-brand hover:underline"
          >
            ← Về cửa hàng
          </Link>

          {/* Thông báo thực tế thay cho badge cố định */}
          <NotificationBell />

          {/* Thông tin quản trị viên */}
          <div className="flex items-center gap-2 rounded-full border border-gray-100 bg-gray-50 py-1 pl-1.5 pr-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
              {initials}
            </div>

            <span className="hidden text-sm font-semibold text-gray-700 sm:block">
              {user?.fullName}
            </span>
          </div>

          {/* Đăng xuất */}
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoggingOut ? "Đang đăng xuất..." : "Đăng xuất"}
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          {logoutError && (
            <p
              role="alert"
              className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
            >
              {logoutError}
            </p>
          )}

          {children}
        </main>
      </div>
    </div>
  );
}