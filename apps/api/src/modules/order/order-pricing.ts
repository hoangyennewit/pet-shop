import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FREE_SHIPPING_THRESHOLD, SHIPPING_FEE } from '@pet-shop/shared';
import { PromotionRow } from './interfaces/promotion-row.js';

const vnd = (n: number) => n.toLocaleString('vi-VN');

export const DEFAULT_SHIPPING_FEE = SHIPPING_FEE;
export const DEFAULT_FREE_SHIP_THRESHOLD = FREE_SHIPPING_THRESHOLD;

export function calcShippingFee(subtotal: number, fee: number, freeFrom: number) {
  return subtotal >= freeFrom ? 0 : fee;
}

/** Phí ship theo cấu hình SHIPPING_FEE và FREE_SHIP_THRESHOLD; dùng chung cho trang thanh toán và đặt hàng. */
export function calcShippingFeeFromConfig(subtotal: number, config: ConfigService) {
  return calcShippingFee(
    subtotal,
    Number(config.get('SHIPPING_FEE') ?? DEFAULT_SHIPPING_FEE),
    Number(config.get('FREE_SHIP_THRESHOLD') ?? DEFAULT_FREE_SHIP_THRESHOLD),
  );
}

/** Ném lỗi nếu mã không dùng được cho đơn có tạm tính `subtotal`. */
export function assertPromotionUsable(promo: PromotionRow | null, subtotal: number): PromotionRow {
  const now = new Date();
  if (!promo || !promo.isActive || now < promo.startAt || now > promo.endAt) {
    throw new BadRequestException('Mã giảm giá không tồn tại hoặc đã hết hạn');
  }
  if (promo.usageLimit !== null && promo.usedCount >= promo.usageLimit) {
    throw new BadRequestException('Mã giảm giá đã hết lượt sử dụng');
  }
  if (subtotal < Number(promo.minOrderValue)) {
    throw new BadRequestException(
      `Đơn hàng tối thiểu ${vnd(Number(promo.minOrderValue))}đ để dùng mã này`,
    );
  }
  return promo;
}

export function calcDiscount(
  promo: Pick<PromotionRow, 'discountType' | 'discountValue' | 'maxDiscountAmount'>, 
  subtotal: number,
  shippingFee: number,
) {
  const value = Number(promo.discountValue);
  const cap = promo.maxDiscountAmount === null ? Infinity : Number(promo.maxDiscountAmount);
  switch (promo.discountType) {
    case 'PERCENT': return Math.min(Math.floor((subtotal * value) / 100), cap);
    case 'FIXED': return Math.min(value, subtotal);
    case 'FREE_SHIP': return Math.min(shippingFee, cap);
  }
}