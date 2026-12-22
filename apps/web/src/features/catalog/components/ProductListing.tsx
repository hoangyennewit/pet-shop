"use client";

import type { Paginated, ProductDto } from "@pet-shop/shared";
import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { catalogApi, type ProductQuery } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/errors";
import { ProductCard } from "./ProductCard";

/** Trang đầu do server render; "Xem thêm" tải các trang sau ở client. Đổi bộ lọc thì remount (key). */
export function ProductListing({ initial, query }: { initial: Paginated<ProductDto>; query: ProductQuery }) {
  const [items, setItems] = useState(initial.items);
  const [page, setPage] = useState(initial.page);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasMore = page < initial.totalPages;

  async function more() {
    setLoading(true);
    setError(null);
    try {
      const res = await catalogApi.products({ ...query, page: page + 1 });
      setItems((cur) => [...cur, ...res.items.filter((p) => !cur.some((c) => c.id === p.id))]);
      setPage(res.page);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  if (items.length === 0) {
    return <EmptyState icon="🔍" title="Không tìm thấy sản phẩm phù hợp" description="Thử đổi từ khóa hoặc bỏ bớt bộ lọc." />;
  }
  return (
    <div>
      <p className="mb-3 text-sm text-neutral-500" aria-live="polite">
        Hiển thị {items.length} / {initial.total} kết quả
      </p>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
      {error && <Alert className="mt-6">{error}</Alert>}
      {hasMore && (
        <div className="mt-8 flex justify-center">
          <Button variant="outline" onClick={more} loading={loading}>
            Xem thêm
          </Button>
        </div>
      )}
    </div>
  );
}
