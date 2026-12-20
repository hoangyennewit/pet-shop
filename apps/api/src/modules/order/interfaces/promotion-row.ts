export interface PromotionRow {
  id: string;
  discountType: 'PERCENT' | 'FIXED' | 'FREE_SHIP';
  discountValue: string;
  maxDiscountAmount: string | null;
  minOrderValue: string;
  usageLimit: number | null;
  usedCount: number;
  startAt: Date;
  endAt: Date;
  isActive: boolean;
}