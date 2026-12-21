import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { calcDiscount, calcShippingFeeFromConfig } from '../order/order-pricing.js';
import { SUPPORTED_PAYMENT_METHODS } from '../payment/entities/payment.enums.js';
import { toUserAddress } from '../user/user-address.util.js';
import { CheckoutRepository } from './checkout.repository.js';
import { CheckoutData } from './interfaces/index.js';

@Injectable()
export class CheckoutService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly repo: CheckoutRepository,
    private readonly config: ConfigService,
  ) {}

  async getCheckoutData(userId: string): Promise<CheckoutData> {
    const em = this.dataSource.manager;
    const [rows, address, profile, vouchers] = await Promise.all([
      this.repo.findSelectedItems(em, userId),
      this.repo.findDefaultAddress(em, userId),
      this.repo.findProfile(em, userId),
      this.repo.findActiveVouchers(em),
    ]);

    const items = rows.map((r) => ({ ...r, lineTotal: r.unitPrice * r.quantity }));
    const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
    // Cùng công thức với OrderService nên số tiền hiển thị khớp số tiền khi đặt hàng
    const shippingFee = items.length ? calcShippingFeeFromConfig(subtotal, this.config) : 0;

    return {
      items,
      address: address ? toUserAddress(address) : null,
      profile,
      vouchers: vouchers.map((v) => {
        const eligible = subtotal > 0 && subtotal >= Number(v.minOrderValue);
        return {
          code: v.code,
          name: v.name,
          type: v.discountType,
          value: Number(v.discountValue),
          maxDiscountAmount: v.maxDiscountAmount ? Number(v.maxDiscountAmount) : null,
          minOrderValue: Number(v.minOrderValue),
          eligible,
          discountAmount: eligible ? calcDiscount(v, subtotal, shippingFee) : 0,
          expiresAt: v.endAt,
        };
      }),
      summary: { subtotal, shippingFee, discount: 0, total: subtotal + shippingFee },
      paymentMethods: [...SUPPORTED_PAYMENT_METHODS],
    };
  }
}