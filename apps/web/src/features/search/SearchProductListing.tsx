"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProductImage } from "@/components/ui/ProductImage";
import { errorMessage } from "@/lib/errors";
import { formatVND } from "@/lib/format";
import { searchProducts, type SearchProductsOptions, type SearchProductsResponse } from "./api";

export function SearchProductListing({
  initial,
  options,
}: {
  initial: SearchProductsResponse;
  options: SearchProductsOptions;
}) {
  const [results, setResults] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasMore = results.page < results.totalPages;

  async function more() {
    setLoading(true);
    setError(null);
    try {
      const next = await searchProducts(results.query, {
        ...options,
        page: results.page + 1,
        limit: results.limit,
      });
      setResults((current) => ({
        ...next,
        items: [
          ...current.items,
          ...next.items.filter((item) => !current.items.some((existing) => existing.productId === item.productId)),
        ],
      }));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  if (results.items.length === 0) {
    return <EmptyState icon="🔍" title="Không tìm thấy sản phẩm phù hợp" description="Thử đổi từ khóa hoặc bỏ bớt bộ lọc." />;
  }

  return (
    <div>
      <p className="mb-3 text-sm text-neutral-500" aria-live="polite">
        {results.correctedQuery && (
          <span className="mb-1 block">Hiển thị kết quả gần đúng cho “{results.correctedQuery}”.</span>
        )}
        Hiển thị {results.items.length} / {results.total} kết quả
      </p>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
        {results.items.map((product) => (
          <article key={product.productId} className="flex flex-col rounded-lg border border-neutral-200 bg-white p-2.5">
            <Link href={`/products/${product.slug}`} className="group">
              <ProductImage
                src={product.thumbnailUrl ?? undefined}
                emoji="🐾"
                alt={product.name}
                className="aspect-square w-full rounded-md"
              />
              <p className="mt-3 line-clamp-2 min-h-10 text-sm font-bold leading-5 group-hover:text-brand">{product.name}</p>
            </Link>
            <p className="mt-1 line-clamp-1 text-xs text-neutral-500">
              {[product.brandName, product.categoryName].filter(Boolean).join(" · ")}
            </p>
            <p className="my-3 text-center text-base font-bold text-red-600">
              {product.minPrice < product.maxPrice && <span className="mr-1 text-xs font-medium text-neutral-500">Từ</span>}
              {formatVND(product.minPrice)}
            </p>
            <Link
              href={`/products/${product.slug}`}
              className="mt-auto rounded-lg bg-brand px-3 py-2 text-center text-sm font-semibold text-white hover:bg-brand/90"
            >
              {product.inStock ? "Xem sản phẩm" : "Hết hàng"}
            </Link>
          </article>
        ))}
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      {hasMore && (
        <div className="mt-8 flex justify-center">
          <Button variant="outline" onClick={more} loading={loading}>Xem thêm</Button>
        </div>
      )}
    </div>
  );
}
