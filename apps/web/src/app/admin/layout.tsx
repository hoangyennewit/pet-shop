"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PawLogo } from "@/components/Icons";

const ADMIN_NAV = [
  { href: "/admin", label: "Tổng quan & Thống kê", icon: "🏠", exact: true },
  { href: "/admin/products", label: "Quản lý sản phẩm", icon: "📦" },
  { href: "/admin/categories", label: "Quản lý danh mục", icon: "📁" },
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

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-gray-900">
      {/* Left Sidebar (khớp thiết kế PawJoy Admin) */}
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

        <nav className="flex-1 space-y-1 px-3 py-2">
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

        <div className="border-t border-gray-100 p-4">
          <Link
            href="/"
            className="flex items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50/70 px-4 py-2.5 text-xs font-bold text-orange-600 transition hover:bg-orange-100"
          >
            ← Quay lại Cửa hàng
          </Link>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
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

          <div className="flex items-center gap-4">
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
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-300 text-xs font-bold text-gray-700">
                AD
              </div>
              <span className="text-sm font-semibold text-gray-700">
                Admin ▾
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
