"use client";

import type { ProductDto } from "@pet-shop/shared";
import Link from "next/link";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ProductImage } from "@/components/ui/ProductImage";
import { useCart } from "@/features/cart/CartProvider";
import { formatVND } from "@/lib/format";
import { hasPriceRange, productAvailable, variantAvailable } from "../lib";

export function ProductCard({ product }: { product: ProductDto }) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const available = productAvailable(product);
  // Theo Figma, thẻ sản phẩm luôn có nút "Thêm vào giỏ": thêm phân loại rẻ nhất còn hàng (khách đổi phân loại ở trang chi tiết).
  const single = product.variants.filter(variantAvailable).sort((a, b) => a.price - b.price)[0] ?? product.variants[0] ?? null;

  return (
    <div className="flex flex-col rounded-lg border border-neutral-200 bg-white p-2.5">
      <Link href={`/products/${product.slug}`} className="group relative">
        <ProductImage src={product.images[0]} emoji={product.emoji} alt={product.name} className="aspect-square w-full rounded-md" />
        {product.type === "service" && (
          <span className="absolute top-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold text-brand">Dịch vụ</span>
        )}
        {!available && (
          <span className="absolute inset-0 flex items-center justify-center rounded-md bg-white/70 text-sm font-bold text-neutral-700">Hết hàng</span>
        )}
        <h3 className="mt-3 line-clamp-2 min-h-10 text-sm font-bold leading-5 group-hover:text-brand">{product.name}</h3>
      </Link>
      <p className="my-3 text-center text-base font-bold text-red-600">
        {hasPriceRange(product) && <span className="mr-1 text-xs font-medium text-neutral-500">Từ</span>}
        {formatVND(product.minPrice)}
      </p>
      {single ? (
        <Button
          variant="soft"
          className="w-full"
          disabled={!variantAvailable(single)}
          onClick={() => {
            add({ variantId: single.id, productSlug: product.slug, quantity: 1 });
            setAdded(true);
            setTimeout(() => setAdded(false), 1500);
          }}
        >
          {!variantAvailable(single) ? "Hết hàng" : added ? "✓ Đã thêm" : "🛒 Thêm vào giỏ"}
        </Button>
      ) : (
        <ButtonLink href={`/products/${product.slug}`} variant={available ? "soft" : "outline"} className="w-full">
          {available ? "Chọn phân loại" : "Hết hàng"}
        </ButtonLink>
      )}
    </div>
  );
}
