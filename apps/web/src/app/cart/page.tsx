"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useCart } from "@/context/CartContext";
import {
  AVAILABLE_COUPONS,
  INITIAL_PRODUCTS,
  formatVnd,
  type Coupon,
} from "@/data/mockData";
import {
  SHIPPING_CARRIERS,
  SHIPPING_ZONES,
  type ShippingCarrierId,
  type VerifiedOrderRecord,
} from "@/lib/pricing";
import { TicketIcon, TrashIcon } from "@/components/Icons";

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
    appliedCoupon,
    shippingZoneId,
    carrier,
    pricingBreakdown,
    serverSynced,
    selectedSubtotal,
    shippingFee,
    discountAmount,
    finalTotal,
    addToCart,
    updateQuantity,
    removeFromCart,
    toggleSelectItem,
    toggleSelectAll,
    clearSelectedItems,
    setShippingZoneId,
    setCarrier,
    applyCoupon,
    applyCouponCode,
    placeVerifiedOrder,
  } = useCart();

  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [verifiedOrder, setVerifiedOrder] = useState<VerifiedOrderRecord | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);

  const selectedCount = items.filter((i) => i.selected).length;
  const allSelected = items.length > 0 && selectedCount === items.length;

  const handleApplyInputCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = applyCouponCode(couponInput);
    setCouponMsg({ ok: res.ok, text: res.message });
    if (res.ok) setCouponInput("");
  };

  const handleSelectModalCoupon = (coupon: Coupon) => {
    if (selectedSubtotal < coupon.minOrderValue) return;
    applyCoupon(coupon);
    setCouponMsg({ ok: true, text: `Đã áp dụng mã ${coupon.code}!` });
    setCouponModalOpen(false);
  };

  const handlePlaceOrder = async () => {
    if (selectedCount === 0 || submitting) return;
    setSubmitting(true);
    try {
      const order = await placeVerifiedOrder();
      if (order) {
        setVerifiedOrder(order);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-gray-50/60">
      <Navbar />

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

        {/* Snapshot đơn hàng đã được tính toán lại khi đặt hàng */}
        {verifiedOrder && (
          <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold">
                  Đặt hàng thành công — Mã đơn {verifiedOrder.orderId}
                </h2>
                <p className="mt-1 text-xs text-emerald-800">
                  {verifiedOrder.verifiedByServer
                    ? "Đã được Backend xác thực và lưu snapshot giá tại thời điểm đặt hàng."
                    : "Đã tính toán lại toàn bộ giá và lưu snapshot đơn hàng (chế độ local khi API chưa bật)."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVerifiedOrder(null)}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Đóng
              </button>
            </div>

            <dl className="mt-4 grid gap-2 rounded-xl bg-white/80 p-3.5 text-xs sm:grid-cols-5">
              <div>
                <dt className="text-gray-500">Giá gốc</dt>
                <dd className="font-bold text-gray-900">
                  {formatVnd(verifiedOrder.pricingSnapshot.baseTotal)}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Giảm giá SP</dt>
                <dd className="font-bold text-emerald-700">
                  −{formatVnd(verifiedOrder.pricingSnapshot.productDiscountTotal)}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">
                  Voucher{" "}
                  {verifiedOrder.pricingSnapshot.voucherCode
                    ? `(${verifiedOrder.pricingSnapshot.voucherCode})`
                    : ""}
                </dt>
                <dd className="font-bold text-emerald-700">
                  −{formatVnd(verifiedOrder.pricingSnapshot.voucherDiscount)}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Phí vận chuyển</dt>
                <dd className="font-bold text-gray-900">
                  {verifiedOrder.pricingSnapshot.shippingFee === 0
                    ? "Miễn phí"
                    : formatVnd(verifiedOrder.pricingSnapshot.shippingFee)}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Tổng thanh toán</dt>
                <dd className="font-extrabold text-[#E53935]">
                  {formatVnd(verifiedOrder.pricingSnapshot.finalTotal)}
                </dd>
              </div>
            </dl>
          </div>
        )}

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

              <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs">
                <h2 className="text-sm font-bold text-gray-800">
                  Mua thêm cùng Boss
                </h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {INITIAL_PRODUCTS.slice(4, 6).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 rounded-xl border border-gray-100 p-2.5"
                    >
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-gray-50">
                        <Image
                          src={p.image}
                          alt={p.name}
                          fill
                          sizes="48px"
                          className="object-contain p-1"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-gray-800">
                          {p.name}
                        </p>
                        <p className="text-xs font-bold text-[#E53935]">
                          {formatVnd(p.price)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => addToCart(p, 1)}
                        className="rounded-lg bg-orange-50 px-2.5 py-1.5 text-xs font-bold text-orange-600 hover:bg-orange-100"
                      >
                        + Thêm
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Shipping + Coupon + Order Summary */}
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

              {/* Coupon Box */}
              <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900">
                    <TicketIcon className="h-4 w-4 text-orange-500" />
                    Mã giảm giá PawJoy
                  </h2>
                  <button
                    type="button"
                    onClick={() => setCouponModalOpen(true)}
                    className="text-xs font-bold text-orange-600 hover:underline"
                  >
                    Chọn mã giảm giá
                  </button>
                </div>

                <form
                  onSubmit={handleApplyInputCode}
                  className="mt-3 flex gap-2"
                >
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Nhập mã (VD: PAWJOY50K)"
                    className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm uppercase outline-none focus:border-orange-400"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-orange-600"
                  >
                    Áp dụng
                  </button>
                </form>

                {couponMsg && (
                  <p
                    className={`mt-2 text-xs font-medium ${
                      couponMsg.ok ? "text-emerald-600" : "text-red-500"
                    }`}
                  >
                    {couponMsg.text}
                  </p>
                )}

                {appliedCoupon && (
                  <div className="mt-3 flex items-center justify-between rounded-xl border border-orange-200 bg-orange-50 px-3 py-2">
                    <div>
                      <p className="text-xs font-extrabold text-orange-700">
                        {appliedCoupon.code}
                      </p>
                      <p className="text-[11px] text-orange-600">
                        {pricingBreakdown.voucherCode
                          ? appliedCoupon.title
                          : pricingBreakdown.voucherReason}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        applyCoupon(null);
                        setCouponMsg(null);
                      }}
                      className="text-xs font-bold text-gray-500 hover:text-red-600"
                    >
                      Gỡ
                    </button>
                  </div>
                )}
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
                  disabled={selectedCount === 0 || submitting}
                  onClick={handlePlaceOrder}
                  className="mt-5 w-full rounded-xl bg-orange-500 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-gray-300"
                >
                  {submitting
                    ? "Đang xác thực đơn hàng..."
                    : `Đặt hàng (${selectedCount})`}
                </button>
              </div>
            </aside>
          </div>
        )}
      </main>

      {/* Modal chọn mã giảm giá */}
      {couponModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Chọn mã giảm giá"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <h3 className="flex items-center gap-2 text-base font-extrabold text-gray-900">
                <TicketIcon className="h-5 w-5 text-orange-500" />
                Chọn mã giảm giá PawJoy
              </h3>
              <button
                type="button"
                onClick={() => setCouponModalOpen(false)}
                className="rounded-lg px-2 py-1 text-sm font-bold text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <div className="max-h-[65vh] space-y-3 overflow-y-auto p-5">
              {AVAILABLE_COUPONS.map((coupon) => {
                const eligible = selectedSubtotal >= coupon.minOrderValue;
                const isSelected = appliedCoupon?.id === coupon.id;

                return (
                  <div
                    key={coupon.id}
                    className={`flex items-center justify-between gap-4 rounded-xl border p-4 transition ${
                      isSelected
                        ? "border-orange-500 bg-orange-50/70"
                        : eligible
                          ? "border-gray-200 hover:border-orange-300"
                          : "border-gray-100 bg-gray-50 opacity-65"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-orange-500 px-2 py-0.5 text-xs font-extrabold text-white">
                          {coupon.code}
                        </span>
                        <span className="text-[11px] font-medium text-gray-400">
                          HSD: {coupon.expiresAt}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-bold text-gray-900">
                        {coupon.title}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {coupon.description}
                      </p>
                      {!eligible && (
                        <p className="mt-1 text-xs font-semibold text-red-500">
                          Cần mua thêm{" "}
                          {formatVnd(coupon.minOrderValue - selectedSubtotal)}{" "}
                          để áp dụng.
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!eligible}
                      onClick={() => handleSelectModalCoupon(coupon)}
                      className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition ${
                        isSelected
                          ? "bg-emerald-600 text-white"
                          : "bg-orange-500 text-white hover:bg-orange-600 disabled:bg-gray-300"
                      }`}
                    >
                      {isSelected ? "Đang dùng" : "Chọn"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
