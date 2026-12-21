'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';

export function SearchBar({ onSearched }: { onSearched?: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState('');

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const q = query.trim();
    if (!q) return;
    router.push(`/products?q=${encodeURIComponent(q)}`);
    onSearched?.();
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="relative w-full">
      <label htmlFor="site-search" className="sr-only">
        Tìm sản phẩm
      </label>
      <button
        type="submit"
        aria-label="Tìm kiếm"
        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-orange-600"
      >
        <Search className="h-4 w-4" aria-hidden />
      </button>
      <input
        id="site-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Tìm hạt chó, cát mèo, đồ chơi..."
        className="h-10 w-full rounded-full border border-orange-100 bg-orange-50/60 pl-10 pr-4 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-orange-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-200"
      />
    </form>
  );
}