import { describe, expect, it } from "vitest";
import { calcOrderTotals, canTransition, customerCanCancel } from "./pricing.js";

describe("pricing", () => {
  it("tính phí ship dưới ngưỡng miễn phí", () => {
    expect(calcOrderTotals([{ unitPrice: 100_000, quantity: 2 }])).toEqual({ subtotal: 200_000, shippingFee: 30_000, total: 230_000 });
  });
  it("miễn phí ship từ 500k", () => {
    expect(calcOrderTotals([{ unitPrice: 250_000, quantity: 2 }]).shippingFee).toBe(0);
  });
  it("chỉ cho phép chuyển trạng thái hợp lệ", () => {
    expect(canTransition("pending", "processing")).toBe(true);
    expect(canTransition("pending", "delivered")).toBe(false);
    expect(canTransition("delivered", "cancelled")).toBe(false);
    expect(customerCanCancel("shipping")).toBe(false);
  });
});
