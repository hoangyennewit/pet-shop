'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { CustomerHeader } from './CustomerHeader';

export function CustomerLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isStandaloneRoute =
    pathname === '/login' ||
    pathname.startsWith('/auth') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/staff');

  if (isStandaloneRoute) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen flex-col bg-orange-50/40">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow"
      >
        Bỏ qua đến nội dung chính
      </a>
      <CustomerHeader />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>
      <footer className="border-t border-orange-100 bg-white py-6 text-center text-xs text-neutral-500">
        © PawJoy — Cửa hàng thú cưng
      </footer>
    </div>
  );
}