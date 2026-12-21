"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Coupon } from "@/features/promotions/types";
import { getActivePromotions } from "@/features/promotions/api";
import { syncCart } from "@/features/cart/api";
import type { Product } from "@/features/products/types";
import {
  calculatePriceLocal,
  type PriceBreakdown,
  type ShippingCarrierId,
} from "@/lib/pricing";

export interface CartItem {
  product: Product;
  quantity: number;
  selected: boolean;
}

interface CartContextValue {
  items: CartItem[];
  availableCoupons: Coupon[];
  availableCouponsError: string | null;
  appliedCoupon: Coupon | null;
  shippingZoneId: string | null;
  carrier: ShippingCarrierId;
  pricingBreakdown: PriceBreakdown;
  totalCount: number;
  selectedSubtotal: number;
  shippingFee: number;
  discountAmount: number;
  finalTotal: number;
  addToCart: (product: Product, qty?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  toggleSelectItem: (productId: string) => void;
  toggleSelectAll: (selected: boolean) => void;
  clearSelectedItems: () => void;
  setShippingZoneId: (zoneId: string | null) => void;
  setCarrier: (carrier: ShippingCarrierId) => void;
  applyCoupon: (coupon: Coupon | null) => void;
  syncCartToBackend: () => Promise<number>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [availableCoupons, setAvailableCoupons] = useState<Coupon[]>([]);
  const [availableCouponsError, setAvailableCouponsError] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [shippingZoneId, setShippingZoneId] = useState<string | null>(null);
  const [carrier, setCarrier] = useState<ShippingCarrierId>("standard");

  useEffect(() => {
    const controller = new AbortController();
    void getActivePromotions(controller.signal)
      .then(setAvailableCoupons)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setAvailableCouponsError(
            error instanceof Error ? error.message : "Không thể tải voucher.",
          );
        }
      });
    return () => controller.abort();
  }, []);

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const selectedItems = useMemo(
    () => items.filter((item) => item.selected),
    [items],
  );

  // Local mirror calculation (identical formula to Backend PricingService)
  const localBreakdown = useMemo(
    () =>
      calculatePriceLocal({
        items: selectedItems.map((i) => ({
          product: i.product,
          quantity: i.quantity,
        })),
        coupons: availableCoupons,
        voucherCode: appliedCoupon?.code ?? null,
        shippingZoneId,
        carrier,
      }),
    [selectedItems, appliedCoupon, shippingZoneId, carrier, availableCoupons],
  );

  const pricingBreakdown = localBreakdown;

  const syncCartToBackend = useCallback(async () => {
    const cartItems = items.flatMap(({ product, quantity, selected }) =>
      product.variantId
        ? [{ variantId: product.variantId, quantity, selected }]
        : [],
    );
    if (cartItems.length !== items.length) {
      throw new Error("Một số sản phẩm trong giỏ chưa có biến thể để đặt hàng.");
    }
    const result = await syncCart(
      cartItems,
    );
    return result.itemCount;
  }, [items]);

  const addToCart = (product: Product, qty = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: i.quantity + qty, selected: true }
            : i,
        );
      }
      return [...prev, { product, quantity: qty, selected: true }];
    });
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, quantity } : i)),
    );
  };

  const removeFromCart = (productId: string) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const toggleSelectItem = (productId: string) => {
    setItems((prev) =>
      prev.map((i) =>
        i.product.id === productId ? { ...i, selected: !i.selected } : i,
      ),
    );
  };

  const toggleSelectAll = (selected: boolean) => {
    setItems((prev) => prev.map((i) => ({ ...i, selected })));
  };

  const clearSelectedItems = () => {
    setItems((prev) => prev.filter((i) => !i.selected));
    setAppliedCoupon(null);
  };

  const applyCoupon = (coupon: Coupon | null) => {
    setAppliedCoupon(coupon);
  };

  return (
    <CartContext.Provider
      value={{
        items,
        availableCoupons,
        availableCouponsError,
        appliedCoupon,
        shippingZoneId,
        carrier,
        pricingBreakdown,
        totalCount,
        selectedSubtotal: pricingBreakdown.discountedSubtotal,
        shippingFee: pricingBreakdown.shippingFee,
        discountAmount: pricingBreakdown.voucherDiscount,
        finalTotal: pricingBreakdown.finalTotal,
        addToCart,
        updateQuantity,
        removeFromCart,
        toggleSelectItem,
        toggleSelectAll,
        clearSelectedItems,
        setShippingZoneId,
        setCarrier,
        applyCoupon,
        syncCartToBackend,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
