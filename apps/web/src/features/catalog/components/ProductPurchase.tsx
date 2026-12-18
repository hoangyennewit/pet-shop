"use client";

import type { ProductDto } from "@pet-shop/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ProductImage } from "@/components/ui/ProductImage";
import { useCart } from "@/features/cart/CartProvider";
import { formatVND } from "@/lib/format";
import { productAvailable, variantAvailable } from "../lib";

export function ProductPurchase({ product }: { product: ProductDto }) {
  const router = useRouter();
  const { add } = useCart();
  const firstAvailable = Math.max(0, product.variants.findIndex(variantAvailable));
  const [variantIdx, setVariantIdx] = useState(firstAvailable);
  const [qty, setQty] = useState(1);
  const [imageIdx, setImageIdx] = useState(0);
  const [added, setAdded] = useState(false);
  const variant = product.variants[variantIdx];
  const images = product.images;
  const isService = product.type === "service";
  const canBuy = !!variant && variantAvailable(variant);
  const maxQty = Math.min(99, variant?.stock ?? 99);

  function addToCart() {
    add({ variantId: variant.id, productSlug: product.slug, quantity: qty });
  }

  if (!variant) {
    return <p className="rounded-2xl border border-neutral-200 p-6 text-sm text-neutral-600">Sản phẩm này hiện chưa có phân loại để mua.</p>;
  }

  return (
    <section className="grid gap-8 rounded-2xl border border-neutral-200 p-4 sm:p-6 md:grid-cols-2">
      <div>
        <div className="relative">
          <ProductImage src={images[imageIdx]} emoji={product.emoji} alt={product.name} className="aspect-[4/3] w-full rounded-xl" />
          {images.length > 1 && (
            <>
              <button type="button" aria-label="Ảnh trước" onClick={() => setImageIdx((i) => (i + images.length - 1) % images.length)} className="absolute top-1/2 left-2 size-8 -translate-y-1/2 rounded-full border bg-white">‹</button>
              <button type="button" aria-label="Ảnh sau" onClick={() => setImageIdx((i) => (i + 1) % images.length)} className="absolute top-1/2 right-2 size-8 -translate-y-1/2 rounded-full border bg-white">›</button>
            </>
          )}
        </div>
        {images.length > 1 && (
          <div className="mt-3 flex gap-2">
            {images.map((src, i) => (
              <button key={src} type="button" aria-label={`Ảnh ${i + 1}`} aria-current={i === imageIdx} onClick={() => setImageIdx(i)} className={`rounded-md border-2 ${i === imageIdx ? "border-brand" : "border-transparent"}`}>
                <ProductImage src={src} emoji={product.emoji} alt="" className="size-14 rounded-md" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        <div className="flex flex-wrap items-center gap-2">
          {isService && <span className="rounded-full bg-brand-tint px-2.5 py-0.5 text-xs font-bold text-brand">Dịch vụ</span>}
          <span className="text-xs text-neutral-500">{product.category.emoji} {product.category.name}</span>
        </div>
        <h1 className="mt-1 text-2xl font-bold">{product.name}</h1>
        <p className="mt-1 text-sm text-neutral-500">{isService ? "Đơn vị cung cấp" : "Thương hiệu"}: {product.brand}</p>
        <p className="mt-4 text-3xl font-bold">
          {formatVND(variant.price)}
          {variant.oldPrice && variant.oldPrice > variant.price && (
            <span className="ml-3 text-base font-normal text-neutral-400 line-through">{formatVND(variant.oldPrice)}</span>
          )}
        </p>

        <p className="mt-5 text-xs text-neutral-500" id="variant-label">{isService ? "Gói dịch vụ" : "Trọng lượng / Quy cách"}</p>
        <div className="mt-2 flex flex-wrap gap-3" role="radiogroup" aria-labelledby="variant-label">
          {product.variants.map((v, i) => {
            const ok = variantAvailable(v);
            return (
              <button
                key={v.id}
                type="button"
                role="radio"
                aria-checked={i === variantIdx}
                disabled={!ok}
                onClick={() => {
                  setVariantIdx(i);
                  setQty((q) => Math.min(q, Math.min(99, v.stock ?? 99)) || 1);
                }}
                className={`rounded-lg border px-4 py-2 text-left text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${
                  i === variantIdx ? "border-brand bg-brand-cream text-brand" : "border-neutral-300"
                }`}
              >
                {v.label}
                <span className="block text-xs font-normal text-neutral-500">{ok ? formatVND(v.price) : "Hết hàng"}</span>
              </button>
            );
          })}
        </div>

        {canBuy ? (
          <>
            <div className="mt-5 flex items-center gap-4">
              <span className="text-sm font-semibold">{isService ? "Số lượt" : "Chọn số lượng"}</span>
              <div className="flex items-center rounded-lg border border-neutral-300">
                <button type="button" aria-label="Giảm" className="px-3 py-1.5 disabled:opacity-40" disabled={qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
                <span className="w-10 text-center text-sm font-semibold" aria-live="polite">{qty}</span>
                <button type="button" aria-label="Tăng" className="px-3 py-1.5 disabled:opacity-40" disabled={qty >= maxQty} onClick={() => setQty((q) => Math.min(maxQty, q + 1))}>+</button>
              </div>
              {variant.stock !== null && variant.stock <= 10 && <span className="text-xs text-red-600">Chỉ còn {variant.stock}</span>}
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                className="flex-1 py-3"
                onClick={() => {
                  addToCart();
                  setAdded(true);
                  setTimeout(() => setAdded(false), 1500);
                }}
              >
                {added ? "✓ Đã thêm vào giỏ" : "🛒 Thêm vào giỏ hàng"}
              </Button>
              <Button
                variant="outline"
                className="flex-1 py-3"
                onClick={() => {
                  addToCart();
                  router.push("/checkout");
                }}
              >
                {isService ? "Đặt ngay" : "Mua ngay"}
              </Button>
            </div>
          </>
        ) : (
          <p className="mt-6 rounded-xl bg-neutral-100 px-4 py-3 text-sm font-semibold text-neutral-600">
            {productAvailable(product) ? "Phân loại này đã hết hàng, vui lòng chọn phân loại khác." : "Sản phẩm tạm hết hàng."}
          </p>
        )}
      </div>
    </section>
  );
}
