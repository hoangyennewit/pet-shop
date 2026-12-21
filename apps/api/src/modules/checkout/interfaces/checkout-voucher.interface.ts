export interface CheckoutVoucher {
  code: string;
  name: string;
  /** FREE_SHIP là voucher vận chuyển; PERCENT và FIXED là voucher giảm giá hàng. */
  type: 'PERCENT' | 'FIXED' | 'FREE_SHIP';
  value: number;
  maxDiscountAmount: number | null;
  minOrderValue: number;
  /** Đơn hiện tại đã đủ điều kiện dùng voucher chưa. */
  eligible: boolean;
  /** Số tiền giảm nếu áp voucher này cho đơn hiện tại (0 khi chưa đủ điều kiện). */
  discountAmount: number;
  expiresAt: Date;
}
