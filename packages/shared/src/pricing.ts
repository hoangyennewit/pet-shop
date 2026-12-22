import type { DiscountType, OrderStatus } from "./enums.js";

export const SHIPPING_FEE = 30_000;
export const FREE_SHIPPING_THRESHOLD = 500_000;

/** Phí theo khu vực; không chọn khu vực thì dùng mức chung SHIPPING_FEE / FREE_SHIPPING_THRESHOLD. */
export const SHIPPING_ZONES = [
  { id: "hcm-inner", label: "TP. Hồ Chí Minh (nội thành)", standardFee: 20_000, expressFee: 35_000, freeFrom: 500_000 },
  { id: "hn-inner", label: "Hà Nội (nội thành)", standardFee: 25_000, expressFee: 40_000, freeFrom: 500_000 },
  { id: "other-province", label: "Tỉnh / thành phố khác", standardFee: 35_000, expressFee: 55_000, freeFrom: 700_000 },
] as const;
export type ShippingZoneId = (typeof SHIPPING_ZONES)[number]["id"];
export const SHIPPING_ZONE_IDS = SHIPPING_ZONES.map((z) => z.id) as [ShippingZoneId, ...ShippingZoneId[]];

export const CARRIERS = ["standard", "express"] as const;
export type Carrier = (typeof CARRIERS)[number];
export const CARRIER_LABEL: Record<Carrier, string> = {
  standard: "Giao tiêu chuẩn (2-3 ngày)",
  express: "Giao nhanh (trong ngày)",
};
export const EXPRESS_FEE = 45_000;

export interface Delivery {
  shippingZone?: ShippingZoneId | null;
  carrier?: Carrier;
}

/** Giao nhanh không được miễn phí theo giá trị đơn. */
export function calcShippingFee(subtotal: number, delivery: Delivery = {}): number {
  if (subtotal === 0) return 0;
  const zone = SHIPPING_ZONES.find((z) => z.id === delivery.shippingZone);
  if (delivery.carrier === "express") return zone?.expressFee ?? EXPRESS_FEE;
  return subtotal >= (zone?.freeFrom ?? FREE_SHIPPING_THRESHOLD) ? 0 : (zone?.standardFee ?? SHIPPING_FEE);
}

export interface VoucherRule {
  type: DiscountType;
  value: number;
  maxDiscount: number | null;
  minOrderValue: number;
}

/** Số tiền được giảm; 0 nếu đơn chưa đạt giá trị tối thiểu. */
export function calcDiscount(v: VoucherRule, subtotal: number, shippingFee: number): number {
  if (subtotal === 0 || subtotal < v.minOrderValue) return 0;
  if (v.type === "free_ship") return shippingFee;
  const raw = v.type === "fixed" ? v.value : Math.round((subtotal * v.value) / 100);
  return Math.min(raw, v.maxDiscount ?? raw, subtotal);
}

export function calcOrderTotals(lines: { unitPrice: number; quantity: number }[], voucher?: VoucherRule, delivery?: Delivery) {
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const shippingFee = calcShippingFee(subtotal, delivery);
  const discount = voucher ? calcDiscount(voucher, subtotal, shippingFee) : 0;
  return { subtotal, shippingFee, discount, total: subtotal + shippingFee - discount };
}

const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["processing", "cancelled"],
  processing: ["shipping", "cancelled"],
  shipping: ["delivered"],
  delivered: [],
  cancelled: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function nextStatuses(from: OrderStatus): OrderStatus[] {
  return TRANSITIONS[from];
}

/** Khách chỉ được tự hủy khi đơn chưa giao cho đơn vị vận chuyển. */
export function customerCanCancel(status: OrderStatus): boolean {
  return status === "pending" || status === "processing";
}
