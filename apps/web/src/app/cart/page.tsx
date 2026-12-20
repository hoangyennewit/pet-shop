"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Footer } from "@/components/Footer";
import { useCart } from "@/context/CartContext";
import { formatPrice as formatVnd } from "@/features/checkout/utils/format-price";
import {
  SHIPPING_CARRIERS,
  SHIPPING_ZONES,
  type ShippingCarrierId,
} from "@/lib/pricing";
import { TrashIcon } from "@/components/Icons";

export default function CartPage() {
  const router = useRouter();
  const { user, hydrated } = useAuth();

  useEffect(() => {
    if (hydrated && user?.role === "ADMIN") {
      router.replace("/admin/products");
    }
  }, [hydrated, user, router]);

  const {
    items,
    shippingZoneId,
    carrier,
    pricingBreakdown,
    serverSynced,
    selectedSubtotal,
    shippingFee,
    discountAmount,
    finalTotal,
    updateQuantity,
    removeFromCart,
    toggleSelectItem,
    toggleSelectAll,
    clearSelectedItems,
    setShippingZoneId,
    setCarrier,
  } = useCart();

  const selectedCount = items.filter((i) => i.selected).length;
  const allSelected = items.length > 0 && selectedCount === items.length;

  return (
    <div className="flex min-h-screen flex-col bg-gray-50/60">

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">
              Giỏ hàng của bạn
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Giá đồng bộ với trang chủ — tự động cập nhật khi thay đổi số
              lượng, địa chỉ nhận hàng hoặc mã giảm giá.
            </p>
          </div>
          <Link
            href="/"
            className="text-sm font-semibold text-orange-600 hover:underline"
          >
            ← Tiếp tục mua sắm
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-gray-100 bg-white px-6 py-16 text-center shadow-xs">
            <p className="text-lg font-bold text-gray-800">
              Giỏ hàng của bạn đang trống
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Hãy chọn thêm thức ăn, đồ chơi hoặc phụ kiện cho Boss nhé!
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex rounded-full bg-orange-500 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600"
            >
              Khám phá sản phẩm ngay
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left: Cart Items List */}
            <div className="space-y-4 lg:col-span-8">
              <div className="flex items-center justify-between rounded-2xl border border-gray-100 bg-white px-5 py-3.5 shadow-xs">
                <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-gray-800">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={(e) => toggleSelectAll(e.target.checked)}
                    className="h-4 w-4 rounded accent-orange-500"
                  />
                  <span>
                    Chọn tất cả ({selectedCount}/{items.length} sản phẩm)
                  </span>
                </label>

                {selectedCount > 0 && (
                  <button
                    type="button"
                    onClick={clearSelectedItems}
                    className="text-xs font-semibold text-red-500 hover:underline"
                  >
                    Xóa mục đã chọn
                  </button>
                )}
              </div>

              <div className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xs">
                {items.map(({ product, quantity, selected }) => (
                  <div
                    key={product.id}
                    className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
                  >
                    <div className="flex items-center gap-3.5">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleSelectItem(product.id)}
                        className="h-4 w-4 shrink-0 rounded accent-orange-500"
                      />
                      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          sizes="80px"
                          className="object-contain p-1.5"
                        />
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <span className="inline-block rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-600">
                        {product.category}
                      </span>
                      <h3 className="mt-1 line-clamp-2 text-sm font-bold text-gray-900">
                        {product.name}
                      </h3>
                      {product.variantLabel && (
                        <p className="mt-0.5 text-xs text-gray-500">
                          Phân loại: {product.variantLabel}
                        </p>
                      )}
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-sm font-extrabold text-[#E53935]">
                          {formatVnd(product.price)}
                        </span>
                        {product.originalPrice && (
                          <span className="text-xs text-gray-400 line-through">
                            {formatVnd(product.originalPrice)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                      <div className="flex items-center overflow-hidden rounded-xl border border-gray-200">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(product.id, quantity - 1)
                          }
                          aria-label="Giảm số lượng"
                          className="flex h-8 w-8 items-center justify-center text-base font-bold text-gray-600 hover:bg-gray-100"
                        >
                          −
                        </button>
                        <span className="w-10 text-center text-sm font-bold text-gray-900">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(product.id, quantity + 1)
                          }
                          aria-label="Tăng số lượng"
                          className="flex h-8 w-8 items-center justify-center text-base font-bold text-gray-600 hover:bg-gray-100"
                        >
                          +
                        </button>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-sm font-extrabold text-gray-900">
                          {formatVnd(product.price * quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromCart(product.id)}
                          aria-label="Xóa sản phẩm"
                          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-500"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

            </div>

            {/* Right: Shipping + Order Summary */}
            <aside className="space-y-4 lg:col-span-4">
              {/* Địa chỉ nhận hàng & Đơn vị vận chuyển */}
              <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs">
                <h2 className="text-sm font-bold text-gray-900">
                  📍 Địa chỉ & Vận chuyển
                </h2>
                <div className="mt-3 space-y-2.5">
                  <select
                    value={shippingZoneId ?? ""}
                    onChange={(e) => setShippingZoneId(e.target.value || null)}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs font-medium text-gray-800 outline-none focus:border-orange-400"
                  >
                    <option value="">
                      -- Chọn khu vực nhận hàng (tạm tính 30.000đ) --
                    </option>
                    {SHIPPING_ZONES.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.label} ({formatVnd(z.standardFee)})
                      </option>
                    ))}
                  </select>

                  <select
                    value={carrier}
                    onChange={(e) =>
                      setCarrier(e.target.value as ShippingCarrierId)
                    }
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs font-medium text-gray-800 outline-none focus:border-orange-400"
                  >
                    {SHIPPING_CARRIERS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="mt-2 text-[11px] text-gray-500">
                  {pricingBreakdown.shippingNote}
                </p>
              </div>

              {/* Order Summary */}
              <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-gray-900">
                    Tóm tắt đơn hàng
                  </h2>
                  {serverSynced && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      API xác thực
                    </span>
                  )}
                </div>

                <dl className="mt-4 space-y-2.5 text-sm">
                  <div className="flex justify-between text-gray-500">
                    <dt>Giá gốc ({selectedCount} sản phẩm)</dt>
                    <dd>{formatVnd(pricingBreakdown.baseTotal)}</dd>
                  </div>
                  {pricingBreakdown.productDiscountTotal > 0 && (
                    <div className="flex justify-between text-emerald-600">
                      <dt>Giảm giá sản phẩm</dt>
                      <dd className="font-semibold">
                        −{formatVnd(pricingBreakdown.productDiscountTotal)}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between text-gray-600">
                    <dt>Tạm tính sau giảm giá</dt>
                    <dd className="font-semibold text-gray-900">
                      {formatVnd(selectedSubtotal)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-emerald-600">
                    <dt>
                      Giảm giá voucher
                      {pricingBreakdown.voucherCode
                        ? ` (${pricingBreakdown.voucherCode})`
                        : ""}
                    </dt>
                    <dd className="font-bold">−{formatVnd(discountAmount)}</dd>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <dt>
                      Phí vận chuyển
                      {pricingBreakdown.shippingIsEstimated ? " (tạm tính)" : ""}
                    </dt>
                    <dd className="font-semibold text-gray-900">
                      {shippingFee === 0 ? "Miễn phí" : formatVnd(shippingFee)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-gray-100 pt-3 text-base">
                    <dt className="font-bold text-gray-900">Tổng thanh toán</dt>
                    <dd className="text-lg font-extrabold text-[#E53935]">
                      {formatVnd(finalTotal)}
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  disabled={selectedCount === 0}
                  onClick={() => router.push("/checkout")}
                  className="mt-5 w-full rounded-xl bg-orange-500 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-gray-300"
                >
                  Đặt hàng ({selectedCount})
                </button>
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
