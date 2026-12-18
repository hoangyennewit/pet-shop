"use client";

import type { ProductDto, ProductVariantDto } from "@pet-shop/shared";
import { useMemo } from "react";
import { catalogApi } from "@/lib/api/endpoints";
import { ApiRequestError } from "@/lib/api/client";
import { useAsync } from "@/lib/use-async";
import type { CartItem } from "@/lib/cart";
import { useCart } from "./CartProvider";

export type CartLine = { item: CartItem; product: ProductDto; variant: ProductVariantDto };

/** Ghép giỏ hàng với dữ liệu mới nhất từ server (giá, tồn kho). */
export function useCartLines() {
  const { items } = useCart();
  const slugs = useMemo(() => [...new Set(items.map((i) => i.productSlug))].sort(), [items]);
  const { data, error, loading, reload } = useAsync(async (signal) => {
    const res = await Promise.all(
      slugs.map((s) =>
        catalogApi.product(s, { signal }).catch((e) => {
          if (e instanceof ApiRequestError && e.status === 404) return null;
          throw e;
        }),
      ),
    );
    return res.filter((p): p is ProductDto => p !== null);
  }, slugs.join(","));

  const { lines, stale } = useMemo(() => {
    const lines: CartLine[] = [];
    const stale: CartItem[] = [];
    for (const item of items) {
      const product = data?.find((p) => p.slug === item.productSlug);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      if (product && variant) lines.push({ item, product, variant });
      else if (data) stale.push(item);
    }
    return { lines, stale };
  }, [items, data]);

  return { lines, stale, loading: loading && !data, error, reload };
}
