'use client';

import Link from 'next/link';
import { UserMenu } from '../shared/UserMenu';
import { useHeaderSession } from './header-state';

export function HeaderUser() {
  const { user, loading, logout } = useHeaderSession();

  if (loading) return <div className="h-10 w-10 animate-pulse rounded-full bg-orange-100" aria-hidden />;
  if (user) return <UserMenu user={user} onLogout={logout} />;

  return (
    <div className="flex items-center gap-1.5">
      <Link
        href="/auth/login"
        className="rounded-lg px-3 py-2 text-sm font-semibold text-neutral-700 hover:bg-orange-50"
      >
        Đăng nhập
      </Link>
    </div>
  );
}