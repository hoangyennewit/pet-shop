"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth } from "@/features/auth/AuthProvider";
import { useCart } from "@/features/cart/CartProvider";
import { NotificationBell } from "@/features/notification/NotificationBell";
import { suggestApi } from "@/lib/api/endpoints";
import { useDismiss } from "@/lib/use-dismiss";
import { Logo } from "./Logo";

export function SiteHeader() {
  const router = useRouter();
  const { count } = useCart();
  const [term, setTerm] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);

  useEffect(() => {
    const q = term.trim();
    if (q.length < 2) return;
    const ac = new AbortController();
    const timer = setTimeout(() => {
      suggestApi.products(q, { signal: ac.signal }).then((rows) => setSuggestions(rows.map((r) => r.name)), () => {});
    }, 250);
    return () => {
      clearTimeout(timer);
      ac.abort();
    };
  }, [term]);

  function onSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  }

  return (
    <header className="sticky top-0 z-30 border-b border-brand-tint bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-[1320px] items-center gap-4 px-4 sm:gap-6 sm:px-6">
        <Logo />
        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 text-sm font-semibold sm:flex">
          <Link href="/" className="rounded-full px-4 py-2 text-neutral-600 hover:bg-brand-tint">
            Trang chủ
          </Link>
          <Link href="/shop" className="rounded-full bg-brand-tint px-4 py-2 text-brand">
            Cửa hàng
          </Link>
        </nav>
        <form onSubmit={onSearch} className="ml-auto hidden max-w-md flex-1 md:block" role="search">
          <label htmlFor="site-search" className="sr-only">
            Tìm kiếm sản phẩm
          </label>
          <input
            id="site-search"
            type="search"
            name="q"
            maxLength={100}
            list="search-suggestions"
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Tìm hạt chó, cát mèo, đồ chơi..."
            className="w-full rounded-full border border-brand-tint bg-brand-cream px-4 py-2 text-xs outline-none focus:border-brand"
          />
          <datalist id="search-suggestions">
            {suggestions.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </form>
        <div className="ml-auto flex items-center gap-2 sm:gap-3 md:ml-0">
          <NotificationBell />
          <Link href="/cart" className="relative rounded-full bg-brand-tint px-4 py-2 text-xs font-bold text-[#c4500a]" aria-label={`Giỏ hàng, ${count} sản phẩm`}>
            <span aria-hidden="true">🛍 </span>
            Giỏ hàng
            {count > 0 && (
              <span className="absolute -top-1 -right-1 flex min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] leading-4 text-white">
                {count > 99 ? "99+" : count}
              </span>
            )}
          </Link>
          <UserMenu />
        </div>
      </div>
    </header>
  );
}

function UserMenu() {
  const { status, user, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, open, () => setOpen(false));

  if (status === "loading") return <span className="size-9 animate-pulse rounded-full bg-neutral-200" aria-hidden="true" />;
  if (!user) {
    return (
      <div className="flex items-center gap-1 text-xs font-bold">
        <Link href="/login" className="rounded-full px-3 py-2 hover:bg-brand-tint">
          Đăng nhập
        </Link>
        <Link href="/register" className="hidden rounded-full bg-brand px-3 py-2 text-white hover:bg-[#e06000] sm:block">
          Đăng ký
        </Link>
      </div>
    );
  }
  const item = "block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-brand-cream";
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label={`Tài khoản của ${user.fullName}`}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        className="flex size-9 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800"
      >
        {user.fullName.trim().charAt(0).toUpperCase()}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-52 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-lg" onClick={() => setOpen(false)}>
          <p className="truncate px-3 py-2 text-xs text-neutral-500">{user.email}</p>
          <Link href="/account/profile" className={item}>Thông tin cá nhân</Link>
          <Link href="/account/orders" className={item}>Đơn hàng của tôi</Link>
          {user.role !== "customer" && (
            <Link href="/staff" className={item}>Tư vấn khách hàng</Link>
          )}
          {user.role === "admin" && (
            <Link href="/admin" className={`${item} font-semibold text-brand`}>Trang quản trị</Link>
          )}
          <button
            type="button"
            className={`${item} text-red-600`}
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
          >
            Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}
