"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { PawLogo } from "@/components/Icons";

const ADMIN_NAV = [
  { href: "/admin", label: "Tổng quan & Thống kê", icon: "🏠", exact: true },
  { href: "/admin/products", label: "Quản lý sản phẩm", icon: "📦" },
  { href: "/admin/categories", label: "Quản lý danh mục", icon: "📁" },
  { href: "/staff", label: "Nhắn tin tư vấn", icon: "💬" },
  { href: "/admin/products#inventory", label: "Quản lý kho", icon: "🏪" },
  { href: "/admin/products#orders", label: "Quản lý đơn hàng", icon: "🛒" },
  { href: "/admin/products#customers", label: "Quản lý khách hàng", icon: "👥" },
  { href: "/admin/products#promotions", label: "Khuyến mãi & Đánh giá", icon: "🎟️" },
  { href: "/admin/products#settings", label: "Hệ thống", icon: "⚙️" },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, hydrated, logout } = useAuth();
  const [logoutError, setLogoutError] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      router.replace("/login");
    } else if (user.role !== "ADMIN") {
      router.replace("/");
    }
  }, [hydrated, user, router]);

  const handleLogout = async () => {
    setLogoutError(null);
    try {
      await logout();
      router.replace("/login");
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : "Không thể đăng xuất.");
    }
  };

  if (!hydrated || !user || user.role !== "ADMIN") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm font-medium text-gray-500">
        Đang kiểm tra quyền quản trị...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-gray-900">
      {/* Left Sidebar (riêng cho Quản trị viên — KHÔNG có chức năng mua sắm khách hàng) */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-gray-100 bg-white lg:flex">
        <div className="flex items-center gap-3 px-6 py-5">
          <PawLogo size={42} />
          <div>
            <p className="text-lg font-extrabold leading-none text-orange-500">
              PawJoy
            </p>
            <p className="mt-1 text-xs font-semibold text-gray-500">Admin</p>
          </div>
        </div>

        <nav className="space-y-1 px-3 py-2">
          {ADMIN_NAV.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : !item.href.includes("#") && pathname.startsWith(item.href);

            return (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  isActive
                    ? "bg-orange-50 text-orange-600 shadow-2xs"
                    : "text-gray-700 hover:bg-gray-50 hover:text-orange-600"
                }`}
              >
                <span className="text-base">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar Admin */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-100 bg-white/95 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-2 lg:hidden">
            <PawLogo size={32} />
            <span className="font-extrabold text-orange-500">PawJoy Admin</span>
          </div>

          <div className="hidden items-center gap-2 text-xs font-medium text-gray-500 lg:flex">
            <Link
              href="/admin/products"
              className={`rounded-lg px-2.5 py-1 ${
                pathname === "/admin/products"
                  ? "bg-orange-50 font-bold text-orange-600"
                  : "hover:text-gray-800"
              }`}
            >
              Sản phẩm
            </Link>
            <span>/</span>
            <Link
              href="/admin/categories"
              className={`rounded-lg px-2.5 py-1 ${
                pathname === "/admin/categories"
                  ? "bg-orange-50 font-bold text-orange-600"
                  : "hover:text-gray-800"
              }`}
            >
              Danh mục
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Thông báo"
              className="relative flex h-9 w-9 items-center justify-center rounded-full text-gray-600 transition hover:bg-gray-100"
            >
              <span>🔔</span>
              <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                3
              </span>
            </button>

            <div className="flex items-center gap-2 rounded-full border border-gray-100 bg-gray-50 py-1 pl-1.5 pr-3">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-500 text-xs font-bold text-white">
                AD
              </div>
              <span className="text-sm font-semibold text-gray-700">
                {user.fullName}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              Đăng xuất
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8">
          {logoutError && <p role="alert" className="mb-4 text-sm text-red-600">{logoutError}</p>}
          {children}
        </main>
      </div>
    </div>
  );
}
