"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import { useCart } from "@/context/CartContext";
import type { Product } from "@/features/products/types";
import { formatVnd } from "@/lib/format-price";
import { calculatePriceLocal } from "@/lib/pricing";
import { CartIcon } from "@/components/Icons";

export function ProductCard({ product }: { product: Product }) {
  const {
    addToCart,
    appliedCoupon,
    availableCoupons,
    shippingZoneId,
    carrier,
  } = useCart();
  const [added, setAdded] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);

  const breakdown = useMemo(
    () =>
      calculatePriceLocal({
        items: [{ product, quantity: 1 }],
        coupons: availableCoupons,
        voucherCode: appliedCoupon?.code ?? null,
        shippingZoneId,
        carrier,
      }),
    [product, appliedCoupon, availableCoupons, shippingZoneId, carrier],
  );

  const hasDiscount =
    breakdown.productDiscountTotal > 0 || breakdown.voucherDiscount > 0;

  const handleAdd = () => {
    addToCart(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md">
      <div className="relative mb-3 aspect-square w-full overflow-hidden rounded-xl bg-gray-50/70">
        <Image
          src={product.image}
          alt={product.name}
          fill
          unoptimized
          sizes="(max-width: 640px) 50vw, 260px"
          className="object-contain p-3 transition duration-300 group-hover:scale-105"
        />
        {product.isNew && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-orange-500 px-2.5 py-0.5 text-[11px] font-bold text-white">
            Mới
          </span>
        )}
        {breakdown.freeShippingApplied && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
            Freeship
          </span>
        )}
      </div>

      <h3 className="line-clamp-2 min-h-[40px] text-sm font-semibold leading-snug text-gray-800">
        {product.name}
      </h3>

      {/* Giá cuối cùng (sau giảm giá + voucher hợp lệ + phí vận chuyển) + nút xem chi tiết */}
      <div className="mt-2 flex flex-col items-center">
        <button
          type="button"
          onClick={() => setShowBreakdown((v) => !v)}
          title="Nhấn để xem chi tiết cấu thành giá"
          className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-lg px-2 py-0.5 transition hover:bg-orange-50"
        >
          <span className="text-base font-extrabold text-[#E53935]">
            {formatVnd(breakdown.finalTotal)}
          </span>
          {hasDiscount && (
            <span className="text-xs text-gray-400 line-through">
              {formatVnd(breakdown.baseTotal)}
            </span>
          )}
          <span
            aria-label="Chi tiết giá"
            className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-orange-300 text-[10px] font-bold text-orange-600"
          >
            i
          </span>
        </button>

        <p className="mt-0.5 text-center text-[11px] text-gray-500">
          {breakdown.freeShippingApplied
            ? "Miễn phí vận chuyển"
            : breakdown.shippingIsEstimated
              ? `Gồm ship tạm tính ${formatVnd(breakdown.shippingFee)}`
              : `Gồm phí ship ${formatVnd(breakdown.shippingFee)}`}
        </p>
      </div>

      {/* Panel chi tiết các khoản cấu thành giá */}
      {showBreakdown && (
        <div className="mt-2.5 rounded-xl border border-orange-100 bg-orange-50/60 p-3 text-xs text-gray-700">
          <div className="mb-1.5 flex items-center justify-between font-bold text-gray-900">
            <span>Chi tiết giá dự kiến</span>
            <button
              type="button"
              onClick={() => setShowBreakdown(false)}
              className="text-gray-400 hover:text-gray-700"
            >
              ✕
            </button>
          </div>
          <dl className="space-y-1">
            <div className="flex justify-between">
              <dt className="text-gray-500">Giá gốc</dt>
              <dd className="font-medium">{formatVnd(breakdown.baseTotal)}</dd>
            </div>
            {breakdown.productDiscountTotal > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Giảm giá sản phẩm</dt>
                <dd className="font-semibold">
                  −{formatVnd(breakdown.productDiscountTotal)}
                </dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-gray-500">
                Voucher{breakdown.voucherCode ? ` (${breakdown.voucherCode})` : ""}
              </dt>
              <dd
                className={
                  breakdown.voucherDiscount > 0
                    ? "font-semibold text-emerald-700"
                    : "text-gray-400"
                }
              >
                {breakdown.voucherDiscount > 0
                  ? `−${formatVnd(breakdown.voucherDiscount)}`
                  : "0đ"}
              </dd>
            </div>
            {appliedCoupon && !breakdown.voucherCode && (
              <p className="text-[10px] text-amber-700">
                * {breakdown.voucherReason}
              </p>
            )}
            <div className="flex justify-between">
              <dt className="text-gray-500">
                Phí vận chuyển{breakdown.shippingIsEstimated ? " (tạm tính)" : ""}
              </dt>
              <dd className="font-medium">
                {breakdown.shippingFee === 0
                  ? "Miễn phí"
                  : formatVnd(breakdown.shippingFee)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-orange-200/80 pt-1.5 font-extrabold text-gray-900">
              <dt>Tổng thanh toán</dt>
              <dd className="text-[#E53935]">{formatVnd(breakdown.finalTotal)}</dd>
            </div>
          </dl>
        </div>
      )}

      <button
        type="button"
        onClick={handleAdd}
        className={`mt-auto flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition ${
          showBreakdown ? "mt-3" : "mt-3.5"
        } ${
          added
            ? "bg-emerald-500 hover:bg-emerald-600"
            : "bg-[#FF9F5A] hover:bg-orange-500"
        }`}
      >
        <CartIcon className="h-4 w-4" />
        <span>{added ? "Đã thêm vào giỏ!" : "Thêm vào giỏ"}</span>
      </button>
    </div>
  );
}
