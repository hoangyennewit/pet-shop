export interface Coupon {
  id: string;
  code: string;
  title: string;
  description: string;
  type: "PERCENT" | "FIXED" | "FREE_SHIP";
  value: number;
  maxDiscount?: number;
  minOrderValue: number;
  expiresAt: string;
}
