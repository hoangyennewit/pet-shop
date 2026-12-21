'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { LayoutDashboard, LogOut, Package, User } from 'lucide-react';
import type { HeaderUser } from '../customer/header-state';

interface UserMenuProps {
  user: HeaderUser;
  onLogout: () => void | Promise<void>;
}

const roleHome = { ADMIN: '/admin', STAFF: '/staff' } as const;

function initials(name: string) {
  return name.trim().split(/\s+/).slice(-2).map((w) => w[0]?.toUpperCase()).join('');
}

export function UserMenu({ user, onLogout }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const dashboard = user.role === 'CUSTOMER' ? null : roleHome[user.role];
  const handleLogout = async () => {
    setOpen(false);
    setLogoutError(null);
    try {
      await onLogout();
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Không thể đăng xuất.');
    }
  };
  const itemClass =
    'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-neutral-700 hover:bg-orange-50';

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Menu tài khoản"
        className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-orange-100 text-sm font-bold text-orange-700 ring-2 ring-white focus-visible:outline-none focus-visible:ring-orange-300"
      >
        {user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          initials(user.fullName)
        )}
      </button>

      {logoutError && (
        <p role="alert" className="absolute right-0 mt-2 w-60 rounded-lg bg-red-50 p-2 text-xs text-red-700">
          {logoutError}
        </p>
      )}

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 rounded-xl border border-orange-100 bg-white p-1.5 shadow-lg"
        >
          <p className="truncate px-3 py-2 text-sm font-semibold text-neutral-900">{user.fullName}</p>
          <div className="my-1 h-px bg-orange-100" />
          <Link role="menuitem" href="/account" className={itemClass} onClick={() => setOpen(false)}>
            <User className="h-4 w-4" aria-hidden /> Tài khoản của tôi
          </Link>
          <Link role="menuitem" href="/account/orders" className={itemClass} onClick={() => setOpen(false)}>
            <Package className="h-4 w-4" aria-hidden /> Đơn hàng
          </Link>
          {dashboard && (
            <Link role="menuitem" href={dashboard} className={itemClass} onClick={() => setOpen(false)}>
              <LayoutDashboard className="h-4 w-4" aria-hidden /> Trang quản trị
            </Link>
          )}
          <div className="my-1 h-px bg-orange-100" />
          <button
            type="button"
            role="menuitem"
            className={itemClass}
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" aria-hidden /> Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}
