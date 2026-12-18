"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { PawLogo, SearchIcon, ShoppingBagIcon } from "@/components/Icons";

interface NavbarProps {
  onSearch?: (query: string) => void;
}

export function Navbar({ onSearch }: NavbarProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { totalCount } = useCart();
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch?.(query);
  };

  const initials = user?.fullName
    ? user.fullName
        .split(" ")
        .slice(-2)
        .map((w) => w[0])
        .join("")
        .toUpperCase()
    : "HĐ";

  return (
    <header className="sticky top-0 z-40 border-b border-orange-100/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: Logo + Customer Nav (KHÔNG có mục Quản trị) */}
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5">
            <PawLogo size={38} />
            <span className="text-xl font-extrabold tracking-tight text-gray-900">
              Paw<span className="text-orange-500">Joy</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/"
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                pathname === "/"
                  ? "bg-orange-50 text-orange-600"
                  : "text-gray-700 hover:bg-gray-50 hover:text-orange-600"
              }`}
            >
              Trang chủ
            </Link>
            <Link
              href="/#featured-products"
              className="rounded-xl px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 hover:text-orange-600"
            >
              Cửa hàng
            </Link>
          </nav>
        </div>

        {/* Center: Search */}
        <form
          onSubmit={handleSubmit}
          className="hidden max-w-sm flex-1 items-center rounded-full border border-gray-200 bg-gray-50/80 px-3.5 py-2 transition focus-within:border-orange-400 focus-within:bg-white sm:flex"
        >
          <SearchIcon className="mr-2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              onSearch?.(e.target.value);
            }}
            placeholder="Tìm hạt chó, cát mèo, đồ chơi..."
            className="w-full bg-transparent text-sm text-gray-700 outline-none placeholder:text-gray-400"
          />
        </form>

        {/* Right: Cart + Customer Profile / Login */}
        <div className="flex items-center gap-3">
          <Link
            href="/cart"
            className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
              pathname === "/cart"
                ? "bg-orange-500 text-white shadow-sm"
                : "bg-orange-50 text-orange-600 hover:bg-orange-100"
            }`}
          >
            <ShoppingBagIcon className="h-4 w-4" />
            <span>Giỏ hàng</span>
            {totalCount > 0 && (
              <span
                className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold ${
                  pathname === "/cart"
                    ? "bg-white text-orange-600"
                    : "bg-orange-500 text-white"
                }`}
              >
                {totalCount}
              </span>
            )}
          </Link>

          {user ? (
            <Link
              href="/profile"
              title="Thông tin cá nhân"
              className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition ${
                pathname === "/profile"
                  ? "border-orange-500 ring-2 ring-orange-200"
                  : "border-orange-200 hover:border-orange-400"
              } bg-gradient-to-br from-amber-200 to-orange-400 text-sm font-bold text-white shadow-sm`}
            >
              {initials}
            </Link>
          ) : (
            <Link
              href="/login"
              className="rounded-full border border-orange-200 bg-white px-4 py-2 text-sm font-semibold text-orange-600 transition hover:bg-orange-50"
            >
              Đăng nhập
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
