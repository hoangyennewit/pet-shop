/** selected vắng mặt = được chọn. */
export type CartItem = { variantId: string; productSlug: string; quantity: number; selected?: boolean };

export const isSelected = (i: CartItem) => i.selected !== false;

/** Gộp giỏ trên máy vào giỏ đã lưu: cùng phân loại thì lấy theo máy. */
export function mergeCarts(server: CartItem[], local: CartItem[]): CartItem[] {
  const byId = new Map(server.map((i) => [i.variantId, i]));
  for (const i of local) byId.set(i.variantId, i);
  return [...byId.values()].slice(0, 50);
}

export const MAX_QTY = 99;

export type CartAction =
  | { type: "add"; item: CartItem }
  | { type: "setQuantity"; variantId: string; quantity: number }
  | { type: "remove"; variantId: string }
  | { type: "removeMany"; variantIds: string[] }
  | { type: "select"; variantIds: string[]; selected: boolean }
  | { type: "clear" }
  | { type: "hydrate"; items: CartItem[] };

const clamp = (n: number) => Math.min(MAX_QTY, Math.max(1, Math.floor(n)));

export function cartReducer(state: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case "add": {
      const { item } = action;
      const found = state.find((i) => i.variantId === item.variantId);
      if (!found) return [...state, { ...item, quantity: clamp(item.quantity) }];
      return state.map((i) => (i === found ? { ...i, quantity: clamp(i.quantity + item.quantity) } : i));
    }
    case "setQuantity":
      return state.map((i) => (i.variantId === action.variantId ? { ...i, quantity: clamp(action.quantity) } : i));
    case "remove":
      return state.filter((i) => i.variantId !== action.variantId);
    case "removeMany":
      return state.filter((i) => !action.variantIds.includes(i.variantId));
    case "select":
      return state.map((i) => {
        if (!action.variantIds.includes(i.variantId)) return i;
        const rest: CartItem = { variantId: i.variantId, productSlug: i.productSlug, quantity: i.quantity };
        return action.selected ? rest : { ...rest, selected: false };
      });
    case "clear":
      return [];
    case "hydrate":
      return action.items;
  }
}

/** Đọc dữ liệu từ localStorage: bỏ qua mọi phần tử sai định dạng. */
export function parseStoredCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const seen = new Set<string>();
    const out: CartItem[] = [];
    for (const x of data) {
      if (!x || typeof x !== "object") continue;
      const { variantId, productSlug, quantity, selected } = x as Record<string, unknown>;
      if (typeof variantId !== "string" || typeof productSlug !== "string" || typeof quantity !== "number") continue;
      if (!Number.isFinite(quantity) || seen.has(variantId)) continue;
      seen.add(variantId);
      out.push({ variantId, productSlug, quantity: clamp(quantity), ...(selected === false ? { selected: false } : {}) });
    }
    return out;
  } catch {
    return [];
  }
}

export const cartCount = (items: CartItem[]) => items.reduce((s, i) => s + i.quantity, 0);
