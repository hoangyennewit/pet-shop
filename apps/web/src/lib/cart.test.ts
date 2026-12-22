import { describe, expect, it } from "vitest";
import { cartCount, cartReducer, mergeCarts, parseStoredCart, type CartItem } from "./cart";

const a: CartItem = { variantId: "a", productSlug: "sp-a", quantity: 1 };

describe("cartReducer", () => {
  it("thêm mới và cộng dồn cùng biến thể", () => {
    let s = cartReducer([], { type: "add", item: a });
    s = cartReducer(s, { type: "add", item: { ...a, quantity: 2 } });
    expect(s).toEqual([{ ...a, quantity: 3 }]);
  });
  it("giới hạn số lượng 1..99", () => {
    expect(cartReducer([a], { type: "setQuantity", variantId: "a", quantity: 500 })[0].quantity).toBe(99);
    expect(cartReducer([a], { type: "setQuantity", variantId: "a", quantity: 0 })[0].quantity).toBe(1);
    expect(cartReducer([{ ...a, quantity: 98 }], { type: "add", item: { ...a, quantity: 5 } })[0].quantity).toBe(99);
  });
  it("xoá và làm trống", () => {
    expect(cartReducer([a], { type: "remove", variantId: "a" })).toEqual([]);
    expect(cartReducer([a], { type: "clear" })).toEqual([]);
  });
  it("bỏ chọn, xoá nhiều và gộp giỏ", () => {
    const b = { ...a, variantId: "b" };
    expect(cartReducer([a], { type: "select", variantIds: ["a"], selected: false })).toEqual([{ ...a, selected: false }]);
    expect(cartReducer([a, b], { type: "removeMany", variantIds: ["a"] })).toEqual([b]);
    expect(mergeCarts([a, b], [{ ...a, quantity: 5 }])).toEqual([{ ...a, quantity: 5 }, b]);
  });
  it("đếm tổng số lượng", () => {
    expect(cartCount([a, { ...a, variantId: "b", quantity: 4 }])).toBe(5);
  });
});

describe("parseStoredCart", () => {
  it("bỏ qua dữ liệu hỏng và trùng lặp", () => {
    const raw = JSON.stringify([a, a, { variantId: 1 }, null, { variantId: "c", productSlug: "x", quantity: 1000 }]);
    expect(parseStoredCart(raw)).toEqual([a, { variantId: "c", productSlug: "x", quantity: 99 }]);
    expect(parseStoredCart("không phải json")).toEqual([]);
    expect(parseStoredCart(null)).toEqual([]);
  });
});
