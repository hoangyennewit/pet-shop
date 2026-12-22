"use client";

import { calcOrderTotals } from "@pet-shop/shared";
import Link from "next/link";
import { Alert } from "@/components/ui/Alert";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProductImage } from "@/components/ui/ProductImage";
import { PageSpinner } from "@/components/ui/Spinner";
import { variantAvailable } from "@/features/catalog/lib";
import { errorMessage } from "@/lib/errors";
import { isSelected } from "@/lib/cart";
import { formatVND } from "@/lib/format";
import { useCart } from "./CartProvider";
import { OrderSummary } from "./OrderSummary";
import { useCartLines } from "./useCartLines";

export function CartView() {
  const { items, setQuantity, remove, select } = useCart();
  const { lines, stale, loading, error, reload } = useCartLines();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold">Giỏ hàng của bạn</h1>
        <EmptyState icon="🛒" title="Giỏ hàng đang trống" description="Hãy chọn vài món cho bé cưng nhé." action={<ButtonLink href="/shop">Tiếp tục mua sắm</ButtonLink>} />
      </div>
    );
  }
  if (loading) return <PageSpinner label="Đang cập nhật giỏ hàng..." />;
  if (error !== undefined) {
    return (
      <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6">
        <Alert>{errorMessage(error)}</Alert>
        <Button className="mt-4" onClick={reload}>Thử lại</Button>
      </div>
    );
  }

  const buyable = lines.filter((l) => variantAvailable(l.variant) && isSelected(l.item));
  const allSelected = lines.every((l) => isSelected(l.item));
  const totals = calcOrderTotals(buyable.map((l) => ({ unitPrice: l.variant.price, quantity: l.item.quantity })));

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold">Giỏ hàng của bạn ({items.length})</h1>
      {stale.length > 0 && (
        <Alert tone="info" className="mt-4">
          {stale.length} sản phẩm trong giỏ không còn được bán.{" "}
          <button type="button" className="font-semibold underline" onClick={() => stale.forEach((s) => remove(s.variantId))}>
            Xóa khỏi giỏ
          </button>
        </Alert>
      )}
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <ul className="space-y-3">
          <li>
            <label className="flex items-center gap-2 px-1 text-sm font-semibold">
              <input type="checkbox" className="accent-[#ff6f0a]" checked={allSelected} onChange={(e) => select(lines.map((l) => l.item.variantId), e.target.checked)} />
              Chọn tất cả ({lines.filter((l) => isSelected(l.item)).length}/{lines.length})
            </label>
          </li>
          {lines.map(({ item, product, variant }) => {
            const ok = variantAvailable(variant);
            const max = Math.min(99, variant.stock ?? 99);
            return (
              <li key={item.variantId} className="flex gap-4 rounded-2xl border border-neutral-200 p-3 sm:p-4">
                <input
                  type="checkbox"
                  className="self-center accent-[#ff6f0a]"
                  aria-label={`Chọn ${product.name}`}
                  checked={isSelected(item)}
                  onChange={(e) => select([item.variantId], e.target.checked)}
                />
                <ProductImage src={product.images[0]} emoji={product.emoji} alt={product.name} className="size-20 shrink-0 rounded-lg [&_span]:text-4xl" />
                <div className="min-w-0 flex-1">
                  <Link href={`/products/${product.slug}`} className="line-clamp-2 text-sm font-bold hover:text-brand">{product.name}</Link>
                  <p className="text-xs text-neutral-500">{variant.label}</p>
                  {!ok && <p className="mt-1 text-xs font-semibold text-red-600">Hết hàng — sẽ không được tính vào đơn</p>}
                  {ok && variant.stock !== null && item.quantity > variant.stock && <p className="mt-1 text-xs font-semibold text-red-600">Chỉ còn {variant.stock} sản phẩm</p>}
                  <div className="mt-2 flex items-center gap-3">
                    <div className="flex items-center rounded-lg border border-neutral-300 text-sm">
                      <button type="button" aria-label={`Giảm số lượng ${product.name}`} className="px-2.5 py-1 disabled:opacity-40" disabled={item.quantity <= 1} onClick={() => setQuantity(item.variantId, item.quantity - 1)}>−</button>
                      <span className="w-8 text-center font-semibold">{item.quantity}</span>
                      <button type="button" aria-label={`Tăng số lượng ${product.name}`} className="px-2.5 py-1 disabled:opacity-40" disabled={item.quantity >= max} onClick={() => setQuantity(item.variantId, item.quantity + 1)}>+</button>
                    </div>
                    <button type="button" className="text-xs text-neutral-500 hover:text-red-600" onClick={() => remove(item.variantId)}>Xóa</button>
                  </div>
                </div>
                <p className="text-sm font-bold">{formatVND(variant.price * item.quantity)}</p>
              </li>
            );
          })}
        </ul>
        <aside className="space-y-4 self-start">
          <OrderSummary subtotal={totals.subtotal} shippingFee={totals.shippingFee} total={totals.total} />
          <ButtonLink href="/checkout" size="lg" className={`w-full ${buyable.length === 0 ? "pointer-events-none opacity-60" : ""}`} aria-disabled={buyable.length === 0}>
            Thanh toán
          </ButtonLink>
        </aside>
      </div>
    </div>
  );
}
