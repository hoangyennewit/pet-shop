'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { customerNav, isActive } from './nav';

export function CustomerNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Điều hướng chính" className="flex items-center gap-1">
      {customerNav.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`rounded-lg px-4 py-2 text-[15px] font-semibold transition-colors ${
              active ? 'bg-orange-100 text-orange-600' : 'text-neutral-700 hover:bg-orange-50'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}