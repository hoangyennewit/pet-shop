'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { SearchBar } from './SearchBar';
import { customerNav, isActive } from './nav';

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="mobile-nav-panel"
        aria-label={open ? 'Đóng menu' : 'Mở menu'}
        className="flex h-10 w-10 items-center justify-center rounded-lg text-neutral-700 hover:bg-orange-50"
      >
        {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
      </button>

      {open && (
        <div
          id="mobile-nav-panel"
          className="absolute inset-x-0 top-full space-y-3 border-b border-orange-100 bg-white px-4 py-4 shadow-md"
        >
          <SearchBar onSearched={() => setOpen(false)} />
          <nav aria-label="Điều hướng chính" className="flex flex-col gap-1">
            {customerNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(pathname, item.href) ? 'page' : undefined}
                className={`rounded-lg px-3 py-2.5 text-[15px] font-semibold ${
                  isActive(pathname, item.href) ? 'bg-orange-100 text-orange-600' : 'text-neutral-700'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
}