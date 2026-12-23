"use client";

import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { cartCount, cartReducer, parseStoredCart, type CartAction, type CartItem } from "@/lib/cart";

// Giỏ hàng lưu ở localStorage (chỉ định danh biến thể + số lượng, giá luôn lấy lại từ server).
const KEY = "pj_cart";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
const getSnapshot = () => {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
};

function dispatch(action: CartAction) {
  const next = cartReducer(parseStoredCart(getSnapshot()), action);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* bộ nhớ đầy hoặc bị chặn: bỏ qua */
  }
  listeners.forEach((l) => l());
}

type CartContextValue = {
  items: CartItem[];
  count: number;
  hydrated: boolean;
  add: (item: CartItem) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => null);
  const hydrated = raw !== null;
  const value = useMemo<CartContextValue>(() => {
    const items = parseStoredCart(raw);
    return {
      items,
      count: cartCount(items),
      hydrated,
      add: (item) => dispatch({ type: "add", item }),
      setQuantity: (variantId, quantity) => dispatch({ type: "setQuantity", variantId, quantity }),
      remove: (variantId) => dispatch({ type: "remove", variantId }),
      clear: () => dispatch({ type: "clear" }),
    };
  }, [raw, hydrated]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart phải nằm trong CartProvider");
  return ctx;
}
