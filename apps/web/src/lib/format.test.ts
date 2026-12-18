import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime, formatVND, safeNextPath } from "./format";

describe("format", () => {
  it("định dạng tiền VND", () => {
    expect(formatVND(1234000)).toBe("1.234.000đ");
    expect(formatVND(0)).toBe("0đ");
  });
  it("định dạng ngày theo giờ Việt Nam", () => {
    expect(formatDate("2026-12-14T17:30:00Z")).toBe("15/12/2026");
    expect(formatDateTime("2026-12-14T03:05:00Z")).toBe("10:05 14/12/2026");
  });
  it("safeNextPath chặn open redirect", () => {
    expect(safeNextPath("/account/orders")).toBe("/account/orders");
    expect(safeNextPath("//evil.com")).toBe("/");
    expect(safeNextPath("https://evil.com")).toBe("/");
    expect(safeNextPath("/login?next=/x")).toBe("/");
    expect(safeNextPath(null, "/account")).toBe("/account");
  });
});
