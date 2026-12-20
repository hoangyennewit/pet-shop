export interface CheckoutVoucherRow {
  code: string;
  name: string;
  discountType: 'PERCENT' | 'FIXED' | 'FREE_SHIP';
  discountValue: string;
  maxDiscountAmount: string | null;
  minOrderValue: string;
  endAt: Date;
}
