"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { useAuth } from "@/features/auth/AuthProvider";
import { cartApi } from "@/lib/api/endpoints";
import { cartCount, cartReducer, isSelected, mergeCarts, parseStoredCart, type CartAction, type CartItem } from "@/lib/cart";

// Giỏ hàng lưu ở localStorage (chỉ định danh biến thể + số lượng, giá luôn lấy lại từ server),
// và đồng bộ lên tài khoản khi đã đăng nhập để dùng được trên nhiều máy.
const KEY = "pj_cart";
const OWNER_KEY = "pj_cart_owner";
let syncing = false;
let pushTimer: ReturnType<typeof setTimeout> | undefined;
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
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

function store(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* bộ nhớ đầy hoặc bị chặn: bỏ qua */
  }
}

function save(items: CartItem[]) {
  store(KEY, JSON.stringify(items));
  listeners.forEach((l) => l());
}

async function send() {
  const items = parseStoredCart(getSnapshot()).map((i) => ({ variantId: i.variantId, quantity: i.quantity, selected: isSelected(i) }));
  // Lỗi mạng: giỏ trên máy vẫn giữ, lần thay đổi sau sẽ gửi lại.
  await cartApi.replace({ items }).catch(() => {});
}

function push() {
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => void send(), 300);
}

/** Gửi ngay giỏ lên tài khoản, dùng trước khi rời trang (vd sang cổng thanh toán). */
async function flush() {
  if (!syncing) return;
  clearTimeout(pushTimer);
  await send();
}

function dispatch(action: CartAction) {
  save(cartReducer(parseStoredCart(getSnapshot()), action));
  if (syncing) push();
}

/** Khi đăng nhập: giỏ của khách vãng lai được gộp vào tài khoản; giỏ của người khác trên máy này bị bỏ. */
async function attach(userId: string) {
  const owner = localStorage.getItem(OWNER_KEY);
  const before = getSnapshot();
  const { items } = await cartApi.get();
  const server: CartItem[] = items.map(({ selected, ...i }) => (selected ? i : { ...i, selected: false }));
  const local = parseStoredCart(getSnapshot());
  const keepLocal = owner === null || (owner === userId && getSnapshot() !== before);
  save(keepLocal ? mergeCarts(server, local) : server);
  store(OWNER_KEY, userId);
  syncing = true;
  if (keepLocal && local.length) push();
}

function detach() {
  syncing = false;
  clearTimeout(pushTimer);
  // Đăng xuất: không để lại giỏ cho người dùng tiếp theo (bản đã lưu vẫn nằm trên tài khoản).
  if (localStorage.getItem(OWNER_KEY) !== null) {
    store(OWNER_KEY, null);
    save([]);
  }
}

type CartContextValue = {
  items: CartItem[];
  count: number;
  add: (item: CartItem) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  removeMany: (variantIds: string[]) => void;
  select: (variantIds: string[], selected: boolean) => void;
  clear: () => void;
  flush: () => Promise<void>;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => null);
  const { user, status } = useAuth();
  const userId = user?.id;
  useEffect(() => {
    if (status === "authed" && userId) void attach(userId).catch(() => {});
    else if (status === "anon") detach();
    return () => {
      syncing = false;
    };
  }, [status, userId]);
  const value = useMemo<CartContextValue>(() => {
    const items = parseStoredCart(raw);
    return {
      items,
      count: cartCount(items),
      add: (item) => dispatch({ type: "add", item }),
      setQuantity: (variantId, quantity) => dispatch({ type: "setQuantity", variantId, quantity }),
      remove: (variantId) => dispatch({ type: "remove", variantId }),
      removeMany: (variantIds) => dispatch({ type: "removeMany", variantIds }),
      select: (variantIds, selected) => dispatch({ type: "select", variantIds, selected }),
      clear: () => dispatch({ type: "clear" }),
      flush,
    };
  }, [raw]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart phải nằm trong CartProvider");
  return ctx;
}
