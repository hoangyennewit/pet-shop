import type { DiscountType, OrderStatus } from "./enums.js";

export const SHIPPING_FEE = 30_000;
export const FREE_SHIPPING_THRESHOLD = 500_000;

export function calcShippingFee(subtotal: number): number {
  return subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0 ? 0 : SHIPPING_FEE;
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

export function calcOrderTotals(lines: { unitPrice: number; quantity: number }[], voucher?: VoucherRule) {
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const shippingFee = calcShippingFee(subtotal);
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
