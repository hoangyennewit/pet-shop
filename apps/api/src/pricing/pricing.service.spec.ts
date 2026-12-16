import { describe, expect, it } from 'vitest';
import { PricingService } from './pricing.service.js';

describe('PricingService', () => {
  const service = new PricingService();

  it('tính đúng giá hiển thị kèm phí vận chuyển tạm tính khi chưa chọn địa chỉ', () => {
    const quote = service.calculateQuote({
      items: [{ productId: 'prod-3', quantity: 1 }], // base 349k, sale 299k
    });

    expect(quote.baseTotal).toBe(349000);
    expect(quote.productDiscountTotal).toBe(50000);
    expect(quote.discountedSubtotal).toBe(299000);
    expect(quote.shippingIsEstimated).toBe(true);
    expect(quote.shippingFee).toBe(30000);
    expect(quote.voucherDiscount).toBe(0);
    expect(quote.finalTotal).toBe(329000);
  });

  it('không trừ voucher nếu đơn chưa đạt giá trị tối thiểu', () => {
    const quote = service.calculateQuote({
      items: [{ productId: 'prod-2', quantity: 1 }], // 15k
      voucherCode: 'PAWJOY50K', // min 300k
      shippingZoneId: 'hcm-inner',
    });

    expect(quote.voucherCode).toBeNull();
    expect(quote.voucherDiscount).toBe(0);
    expect(quote.shippingFee).toBe(20000);
    expect(quote.finalTotal).toBe(35000);
  });

  it('miễn phí vận chuyển cho đơn đạt ngưỡng tại nội thành TP.HCM và áp đúng voucher hợp lệ', () => {
    const quote = service.calculateQuote({
      items: [{ productId: 'prod-1', quantity: 1 }], // base 750k, sale 689k
      voucherCode: 'BOSSYEU15', // 15% of 689k = 103,350đ (< 120k max)
      shippingZoneId: 'hcm-inner',
      carrier: 'standard',
    });

    expect(quote.freeShippingApplied).toBe(true);
    expect(quote.shippingFee).toBe(0);
    expect(quote.voucherCode).toBe('BOSSYEU15');
    expect(quote.voucherDiscount).toBe(103350);
    expect(quote.finalTotal).toBe(689000 - 103350);
  });

  it('tính lại toàn bộ số tiền và lưu snapshot khi tạo đơn hàng', () => {
    const order = service.createVerifiedOrder({
      items: [
        { productId: 'prod-3', quantity: 1 },
        { productId: 'prod-4', quantity: 1 },
      ], // 299k + 189k = 488k
      voucherCode: 'PAWJOY50K',
      shippingZoneId: 'hn-inner',
      carrier: 'standard',
    });

    expect(order.pricingSnapshot.baseTotal).toBe(349000 + 189000);
    expect(order.pricingSnapshot.productDiscountTotal).toBe(50000);
    expect(order.pricingSnapshot.voucherDiscount).toBe(50000);
    expect(order.pricingSnapshot.shippingFee).toBe(25000);
    expect(order.pricingSnapshot.finalTotal).toBe(488000 - 50000 + 25000);
    expect(service.listOrders().length).toBeGreaterThan(0);
  });
});
