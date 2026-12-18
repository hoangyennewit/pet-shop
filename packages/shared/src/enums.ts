export const ROLES = ["customer", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const ORDER_STATUSES = ["pending", "processing", "shipping", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_METHODS = ["bank_transfer", "cod"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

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
