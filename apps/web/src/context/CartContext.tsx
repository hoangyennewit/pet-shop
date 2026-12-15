"use client";

import React, { createContext, useContext, useState } from "react";
import {
  AVAILABLE_COUPONS,
  INITIAL_PRODUCTS,
  type Coupon,
  type Product,
} from "@/data/mockData";

export interface CartItem {
  product: Product;
  quantity: number;
  selected: boolean;
}

interface CartContextValue {
  items: CartItem[];
  appliedCoupon: Coupon | null;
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
  applyCoupon: (coupon: Coupon | null) => void;
  applyCouponCode: (code: string) => { ok: boolean; message: string };
}

const CartContext = createContext<CartContextValue | null>(null);

const INITIAL_CART: CartItem[] = [
  { product: INITIAL_PRODUCTS[0], quantity: 1, selected: true },
  { product: INITIAL_PRODUCTS[2], quantity: 1, selected: true },
  { product: INITIAL_PRODUCTS[3], quantity: 2, selected: false },
];

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(INITIAL_CART);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const selectedItems = items.filter((item) => item.selected);
  const selectedSubtotal = selectedItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );
  const shippingFee = selectedSubtotal > 0 ? 30000 : 0;

  let discountAmount = 0;
  if (appliedCoupon && selectedSubtotal >= appliedCoupon.minOrderValue) {
    if (appliedCoupon.type === "FIXED") {
      discountAmount = Math.min(appliedCoupon.value, selectedSubtotal);
    } else if (appliedCoupon.type === "PERCENT") {
      const raw = Math.round((selectedSubtotal * appliedCoupon.value) / 100);
      discountAmount = appliedCoupon.maxDiscount
        ? Math.min(raw, appliedCoupon.maxDiscount)
        : raw;
    } else if (appliedCoupon.type === "FREE_SHIP") {
      discountAmount = Math.min(appliedCoupon.value, shippingFee);
    }
  }

  const finalTotal = Math.max(0, selectedSubtotal + shippingFee - discountAmount);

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

  const applyCouponCode = (code: string) => {
    const trimmed = code.trim().toUpperCase();
    const found = AVAILABLE_COUPONS.find((c) => c.code === trimmed);
    if (!found) {
      return { ok: false, message: "Mã giảm giá không tồn tại hoặc đã hết hạn." };
    }
    if (selectedSubtotal < found.minOrderValue) {
      return {
        ok: false,
        message: `Đơn hàng tối thiểu ${found.minOrderValue.toLocaleString("vi-VN")}đ để dùng mã này.`,
      };
    }
    setAppliedCoupon(found);
    return { ok: true, message: `Đã áp dụng mã ${found.code}!` };
  };

  return (
    <CartContext.Provider
      value={{
        items,
        appliedCoupon,
        totalCount,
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
        applyCoupon,
        applyCouponCode,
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
