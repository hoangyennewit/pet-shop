'use client';

import Image from 'next/image';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  searchProducts,
  type SearchProductsResponse,
} from '@/features/search/api';
import { formatVnd } from '@/lib/format-price';

type SearchState =
  | { query: string; results: SearchProductsResponse }
  | { query: string; error: string };

export default function ProductsPage() {
  return (
    <Suspense fallback={<p className="py-12 text-center text-slate-500">Đang tải...</p>}>
      <SearchResults />
    </Suspense>
  );
}

function SearchResults() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q')?.trim() ?? '';
  const [state, setState] = useState<SearchState | null>(null);

  useEffect(() => {
    if (!query) return;

    const controller = new AbortController();

    void searchProducts(query, controller.signal)
      .then((response) => {
        if (!controller.signal.aborted) setState({ query, results: response });
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setState({
            query,
            error: cause instanceof Error ? cause.message : 'Không thể tìm sản phẩm.',
          });
        }
      });

    return () => controller.abort();
  }, [query]);

  if (!query) {
    return <p className="py-12 text-center text-slate-500">Nhập từ khóa để tìm sản phẩm.</p>;
  }

  const currentState = state?.query === query ? state : null;
  if (!currentState) {
    return <p className="py-12 text-center text-slate-500">Đang tìm sản phẩm...</p>;
  }

  if ('error' in currentState) {
    return <p role="alert" className="py-12 text-center text-red-600">{currentState.error}</p>;
  }

  const { results } = currentState;
  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#12224b]">
          Kết quả tìm kiếm: “{results.correctedQuery ?? query}”
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {results.total} sản phẩm
        </p>
      </div>

      {!results.items.length ? (
        <p className="rounded-xl bg-white py-12 text-center text-slate-500">
          Không tìm thấy sản phẩm phù hợp.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {results.items.map((product) => (
            <article
              key={product.productId}
              className="overflow-hidden rounded-2xl border border-slate-100 bg-white p-3 shadow-sm"
            >
              <div className="relative aspect-square overflow-hidden rounded-xl bg-slate-50">
                {product.thumbnailUrl ? (
                  <Image
                    src={product.thumbnailUrl}
                    alt={product.name}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 50vw, 25vw"
                    className="object-contain p-3"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-slate-400">
                    Chưa có hình ảnh
                  </div>
                )}
              </div>
              <h2 className="mt-3 line-clamp-2 min-h-10 text-sm font-semibold text-slate-800">
                {product.name}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {product.brandName ?? product.categoryName} · {product.inStock ? 'Còn hàng' : 'Tạm hết hàng'}
              </p>
              <p className="mt-2 font-bold text-[#e8260a]">
                {product.minPrice === product.maxPrice
                  ? formatVnd(product.minPrice)
                  : `${formatVnd(product.minPrice)} – ${formatVnd(product.maxPrice)}`}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
