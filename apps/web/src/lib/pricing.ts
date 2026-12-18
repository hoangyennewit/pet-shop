import {
  AVAILABLE_COUPONS,
  INITIAL_PRODUCTS,
  type Coupon,
  type Product,
} from "@/data/mockData";

export type ShippingCarrierId = "standard" | "express";

export interface ShippingZone {
  id: string;
  label: string;
  standardFee: number;
  expressFee: number;
  freeShipThreshold: number;
}

export interface PriceBreakdown {
  baseTotal: number;
  productDiscountTotal: number;
  discountedSubtotal: number;
  voucherCode: string | null;
  voucherDiscount: number;
  voucherReason: string;
  shippingFee: number;
  rawShippingFee: number;
  shippingIsEstimated: boolean;
  freeShippingApplied: boolean;
  shippingNote: string;
  finalTotal: number;
}

export interface VerifiedOrderRecord {
  orderId: string;
  createdAt: string;
  shippingZoneId: string | null;
  carrier: ShippingCarrierId;
  items: {
    productId: string;
    name: string;
    quantity: number;
    unitBasePrice: number;
    unitSalePrice: number;
    lineTotal: number;
  }[];
  pricingSnapshot: PriceBreakdown;
  verifiedByServer: boolean;
}

export const SHIPPING_ZONES: ShippingZone[] = [
  {
    id: "hcm-inner",
    label: "TP. Hồ Chí Minh (Nội thành)",
    standardFee: 20000,
    expressFee: 35000,
    freeShipThreshold: 500000,
  },
  {
    id: "hn-inner",
    label: "Hà Nội (Nội thành)",
    standardFee: 25000,
    expressFee: 40000,
    freeShipThreshold: 500000,
  },
  {
    id: "other-province",
    label: "Tỉnh / Thành phố khác",
    standardFee: 35000,
    expressFee: 55000,
    freeShipThreshold: 700000,
  },
];

export const SHIPPING_CARRIERS: { id: ShippingCarrierId; label: string }[] = [
  { id: "standard", label: "Giao tiêu chuẩn (2-3 ngày)" },
  { id: "express", label: "Giao nhanh (Trong ngày)" },
];

export const DEFAULT_ESTIMATED_SHIPPING_FEE = 30000;

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:3001";

function parseExpiryEndOfDay(ddmmyyyy: string): number {
  const parts = ddmmyyyy.split("/");
  if (parts.length === 3) {
    const [d, m, y] = parts.map(Number);
    return new Date(y, m - 1, d, 23, 59, 59).getTime();
  }
  return new Date(ddmmyyyy).getTime();
}

function evaluateCouponLocal(
  coupon: Coupon,
  discountedSubtotal: number,
  rawShippingFee: number,
): { eligible: boolean; discount: number; reason: string } {
  if (parseExpiryEndOfDay(coupon.expiresAt) < Date.now()) {
    return { eligible: false, discount: 0, reason: "Voucher đã hết hạn sử dụng." };
  }
  if (discountedSubtotal < coupon.minOrderValue) {
    return {
      eligible: false,
      discount: 0,
      reason: `Chưa đạt đơn tối thiểu ${coupon.minOrderValue.toLocaleString("vi-VN")}đ.`,
    };
  }
  if (coupon.type === "FIXED") {
    return {
      eligible: true,
      discount: Math.min(coupon.value, discountedSubtotal),
      reason: `Áp dụng mã ${coupon.code}`,
    };
  }
  if (coupon.type === "PERCENT") {
    const raw = Math.round((discountedSubtotal * coupon.value) / 100);
    const capped = coupon.maxDiscount ? Math.min(raw, coupon.maxDiscount) : raw;
    return {
      eligible: true,
      discount: Math.min(capped, discountedSubtotal),
      reason: `Áp dụng mã ${coupon.code} (-${coupon.value}%)`,
    };
  }
  return {
    eligible: true,
    discount: Math.min(coupon.value, rawShippingFee),
    reason: `Áp dụng mã miễn phí vận chuyển ${coupon.code}`,
  };
}

/**
 * Công thức thống nhất 100% với Backend PricingService:
 * Giá hiển thị = Giá sản phẩm sau giảm giá - Voucher hợp lệ + Phí vận chuyển
 */
export function calculatePriceLocal(params: {
  items: { product: Product; quantity: number }[];
  voucherCode?: string | null;
  shippingZoneId?: string | null;
  carrier?: ShippingCarrierId;
}): PriceBreakdown {
  const validItems = params.items.filter((i) => i.quantity > 0);
  if (validItems.length === 0) {
    return {
      baseTotal: 0,
      productDiscountTotal: 0,
      discountedSubtotal: 0,
      voucherCode: null,
      voucherDiscount: 0,
      voucherReason: "Chưa có sản phẩm nào được chọn.",
      shippingFee: 0,
      rawShippingFee: 0,
      shippingIsEstimated: !params.shippingZoneId,
      freeShippingApplied: false,
      shippingNote: params.shippingZoneId
        ? "Chưa có sản phẩm"
        : "Vui lòng chọn địa chỉ nhận hàng để tính phí vận chuyển chính xác.",
      finalTotal: 0,
    };
  }

  const baseTotal = validItems.reduce(
    (sum, { product, quantity }) =>
      sum + (product.originalPrice ?? product.price) * quantity,
    0,
  );
  const discountedSubtotal = validItems.reduce(
    (sum, { product, quantity }) => sum + product.price * quantity,
    0,
  );
  const productDiscountTotal = Math.max(0, baseTotal - discountedSubtotal);

  const carrier: ShippingCarrierId =
    params.carrier === "express" ? "express" : "standard";
  const zone = params.shippingZoneId
    ? SHIPPING_ZONES.find((z) => z.id === params.shippingZoneId) ?? null
    : null;

  const shippingIsEstimated = !zone;
  let rawShippingFee = zone
    ? carrier === "express"
      ? zone.expressFee
      : zone.standardFee
    : DEFAULT_ESTIMATED_SHIPPING_FEE;

  let freeShippingApplied = false;
  let shippingNote = zone
    ? `${zone.label} • ${carrier === "express" ? "Giao nhanh" : "Giao tiêu chuẩn"}`
    : "Phí vận chuyển tạm tính (chưa chọn địa chỉ nhận hàng)";

  if (zone && discountedSubtotal >= zone.freeShipThreshold && carrier === "standard") {
    rawShippingFee = 0;
    freeShippingApplied = true;
    shippingNote = `Miễn phí vận chuyển (đơn từ ${zone.freeShipThreshold.toLocaleString("vi-VN")}đ)`;
  }

  let appliedVoucherCode: string | null = null;
  let voucherDiscount = 0;
  let voucherReason = "Chưa áp dụng mã giảm giá.";
  let effectiveShippingFee = rawShippingFee;

  const requested = params.voucherCode?.trim().toUpperCase() || null;
  if (requested) {
    const found = AVAILABLE_COUPONS.find((c) => c.code === requested);
    if (!found) {
      voucherReason = `Mã ${requested} không tồn tại.`;
    } else {
      const evalRes = evaluateCouponLocal(found, discountedSubtotal, rawShippingFee);
      if (evalRes.eligible) {
        appliedVoucherCode = found.code;
        voucherReason = evalRes.reason;
        voucherDiscount = evalRes.discount;
        if (found.type === "FREE_SHIP") {
          effectiveShippingFee = Math.max(0, rawShippingFee - evalRes.discount);
          if (effectiveShippingFee === 0) {
            freeShippingApplied = true;
            shippingNote = `Miễn phí vận chuyển (áp mã ${found.code})`;
          }
        }
      } else {
        voucherReason = evalRes.reason;
      }
    }
  }

  const isFreeShipVoucher =
    appliedVoucherCode &&
    AVAILABLE_COUPONS.find((c) => c.code === appliedVoucherCode)?.type === "FREE_SHIP";
  const productVoucherDeduction = isFreeShipVoucher ? 0 : voucherDiscount;

  const finalTotal =
    Math.max(0, discountedSubtotal - productVoucherDeduction) + effectiveShippingFee;

  return {
    baseTotal,
    productDiscountTotal,
    discountedSubtotal,
    voucherCode: appliedVoucherCode,
    voucherDiscount,
    voucherReason,
    shippingFee: effectiveShippingFee,
    rawShippingFee,
    shippingIsEstimated,
    freeShippingApplied,
    shippingNote,
    finalTotal,
  };
}

export async function fetchCartQuoteFromApi(params: {
  items: { productId: string; quantity: number }[];
  voucherCode?: string | null;
  shippingZoneId?: string | null;
  carrier?: ShippingCarrierId;
}): Promise<PriceBreakdown | null> {
  try {
    const res = await fetch(`${API_BASE}/pricing/quote-cart`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) return null;
    return (await res.json()) as PriceBreakdown;
  } catch {
    return null;
  }
}

export async function submitVerifiedOrderToApi(params: {
  items: { productId: string; quantity: number }[];
  voucherCode?: string | null;
  shippingZoneId?: string | null;
  carrier?: ShippingCarrierId;
}): Promise<VerifiedOrderRecord> {
  try {
    const res = await fetch(`${API_BASE}/pricing/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
      signal: AbortSignal.timeout(2500),
    });
    if (res.ok) {
      const data = (await res.json()) as Omit<
        VerifiedOrderRecord,
        "verifiedByServer"
      >;
      return { ...data, verifiedByServer: true };
    }
  } catch {
    // Fallback when API server is not started locally
  }

  const resolvedItems = params.items
    .map((item) => {
      const product = INITIAL_PRODUCTS.find((p) => p.id === item.productId);
      if (!product) return null;
      return { product, quantity: item.quantity };
    })
    .filter((x): x is { product: Product; quantity: number } => x !== null);

  const snapshot = calculatePriceLocal({
    items: resolvedItems,
    voucherCode: params.voucherCode,
    shippingZoneId: params.shippingZoneId,
    carrier: params.carrier,
  });

  return {
    orderId: `PJ-${Date.now()}`,
    createdAt: new Date().toISOString(),
    shippingZoneId: params.shippingZoneId ?? null,
    carrier: params.carrier === "express" ? "express" : "standard",
    items: resolvedItems.map(({ product, quantity }) => ({
      productId: product.id,
      name: product.name,
      quantity,
      unitBasePrice: product.originalPrice ?? product.price,
      unitSalePrice: product.price,
      lineTotal: product.price * quantity,
    })),
    pricingSnapshot: snapshot,
    verifiedByServer: false,
  };
}
