export const ROLES = ["customer", "staff", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const ORDER_STATUSES = ["pending", "processing", "shipping", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_METHODS = ["bank_transfer", "cod", "zalopay"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** refund_pending = đã thu tiền nhưng đơn bị hủy, cửa hàng cần hoàn tiền. */
export const PAYMENT_STATUSES = ["unpaid", "paid", "refund_pending", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const DISCOUNT_TYPES = ["percent", "fixed", "free_ship"] as const;
export type DiscountType = (typeof DISCOUNT_TYPES)[number];

export const SPECIES = ["dog", "cat"] as const;
export type Species = (typeof SPECIES)[number];

/** product = hàng hóa, service = dịch vụ (spa, tiêm phòng, ...). */
export const PRODUCT_TYPES = ["product", "service"] as const;
export type ProductType = (typeof PRODUCT_TYPES)[number];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Chờ xác nhận",
  processing: "Đang xử lý",
  shipping: "Đang giao",
  delivered: "Đã giao",
  cancelled: "Đã hủy",
};
