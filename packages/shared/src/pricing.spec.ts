import { describe, expect, it } from "vitest";
import { calcOrderTotals, canTransition, customerCanCancel } from "./pricing.js";

describe("pricing", () => {
  it("tính phí ship dưới ngưỡng miễn phí", () => {
    expect(calcOrderTotals([{ unitPrice: 100_000, quantity: 2 }])).toEqual({ subtotal: 200_000, shippingFee: 30_000, discount: 0, total: 230_000 });
  });
  it("áp mã giảm giá: phần trăm có trần, freeship, chưa đủ điều kiện", () => {
    const lines = [{ unitPrice: 100_000, quantity: 4 }];
    const rule = { value: 10, maxDiscount: 30_000, minOrderValue: 100_000 };
    expect(calcOrderTotals(lines, { ...rule, type: "percent" }).total).toBe(400_000);
    expect(calcOrderTotals(lines, { ...rule, type: "free_ship" }).discount).toBe(30_000);
    expect(calcOrderTotals(lines, { ...rule, type: "fixed", minOrderValue: 500_000 }).discount).toBe(0);
  });
  it("phí theo khu vực và giao nhanh", () => {
    const lines = [{ unitPrice: 600_000, quantity: 1 }];
    expect(calcOrderTotals(lines, undefined, { shippingZone: "other-province" }).shippingFee).toBe(35_000);
    expect(calcOrderTotals(lines, undefined, { shippingZone: "hcm-inner" }).shippingFee).toBe(0);
    expect(calcOrderTotals(lines, undefined, { shippingZone: "hn-inner", carrier: "express" }).shippingFee).toBe(40_000);
    expect(calcOrderTotals(lines, undefined, { carrier: "express" }).shippingFee).toBe(45_000);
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
