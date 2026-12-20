export interface CheckoutSummary {
  subtotal: number;
  shippingFee: number;
  /** Chưa áp voucher nào nên luôn là 0; số giảm của từng voucher nằm trong `vouchers`. */
  discount: number;
  total: number;
}
