'use client';

import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { useCartCount } from './header-state';

export function CartButton() {
  const count = useCartCount();
  return (
    <Link
      href="/cart"
      className="relative flex h-10 items-center gap-2 rounded-xl bg-orange-50 px-3.5 text-sm font-bold text-orange-600 transition-colors hover:bg-orange-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
      aria-label={count > 0 ? `Giỏ hàng, ${count} sản phẩm` : 'Giỏ hàng'}
    >
      <ShoppingBag className="h-4 w-4" aria-hidden />
      <span className="hidden sm:inline">Giỏ hàng</span>
      {count > 0 && (
        <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1 text-xs font-bold text-white">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  );
}
