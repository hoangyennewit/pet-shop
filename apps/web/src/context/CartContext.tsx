"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { Coupon, Product } from "@/data/mockData";
import {
  calculatePriceLocal,
  fetchCartQuoteFromApi,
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
  appliedCoupon: Coupon | null;
  shippingZoneId: string | null;
  carrier: ShippingCarrierId;
  pricingBreakdown: PriceBreakdown;
  serverSynced: boolean;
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
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [shippingZoneId, setShippingZoneId] = useState<string | null>(null);
  const [carrier, setCarrier] = useState<ShippingCarrierId>("standard");
  const [serverQuote, setServerQuote] = useState<PriceBreakdown | null>(null);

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
        voucherCode: appliedCoupon?.code ?? null,
        shippingZoneId,
        carrier,
      }),
    [selectedItems, appliedCoupon, shippingZoneId, carrier],
  );

  // Sync with Backend Pricing API whenever items / voucher / address / carrier change
  useEffect(() => {
    let cancelled = false;
    const payload = {
      items: selectedItems.map((i) => ({
        productId: i.product.id,
        quantity: i.quantity,
      })),
      voucherCode: appliedCoupon?.code ?? null,
      shippingZoneId,
      carrier,
    };

    void fetchCartQuoteFromApi(payload).then((quote) => {
      if (!cancelled) {
        setServerQuote(quote);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [selectedItems, appliedCoupon, shippingZoneId, carrier]);

  const pricingBreakdown = serverQuote ?? localBreakdown;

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
        appliedCoupon,
        shippingZoneId,
        carrier,
        pricingBreakdown,
        serverSynced: serverQuote !== null,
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
