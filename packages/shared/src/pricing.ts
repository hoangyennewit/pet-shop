import type { OrderStatus } from "./enums.js";

export const SHIPPING_FEE = 30_000;
export const FREE_SHIPPING_THRESHOLD = 500_000;

export function calcShippingFee(subtotal: number): number {
  return subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0
    ? 0
    : SHIPPING_FEE;
}

export function calcOrderTotals(
  lines: { unitPrice: number; quantity: number }[],
) {
  const subtotal = lines.reduce(
    (s, l) => s + l.unitPrice * l.quantity,
    0,
  );

  const shippingFee = calcShippingFee(subtotal);

  return {
    subtotal,
    shippingFee,
    total: subtotal + shippingFee,
  };
}

const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["confirmed", "processing", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipping", "cancelled"],
  shipping: ["delivered"],
  delivered: ["refunded"],
  cancelled: [],
  refunded: [],
};

/** Kiểm tra trạng thái có được phép chuyển đổi hay không. */
export function canTransition(
  from: OrderStatus,
  to: OrderStatus,
): boolean {
  return TRANSITIONS[from]?.includes(to) ?? false;
}

/** Danh sách trạng thái tiếp theo được phép chuyển đổi. */
export function nextStatuses(from: OrderStatus): OrderStatus[] {
  return [...(TRANSITIONS[from] ?? [])];
}

/** Khách chỉ được tự hủy khi đơn chưa giao cho đơn vị vận chuyển. */
export function customerCanCancel(status: OrderStatus): boolean {
  return canTransition(status, "cancelled");
}