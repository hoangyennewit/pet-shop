import { BadRequestException, Injectable } from '@nestjs/common';
import {
  DEFAULT_ESTIMATED_SHIPPING_FEE,
  SERVER_PRODUCTS,
  SERVER_VOUCHERS,
  SHIPPING_ZONES,
  type PriceBreakdown,
  type ProductQuoteResult,
  type QuoteRequestDto,
  type ServerProduct,
  type ServerVoucher,
  type ShippingCarrierId,
  type VerifiedOrderRecord,
} from './pricing.types.js';

@Injectable()
export class PricingService {
  private readonly orders: VerifiedOrderRecord[] = [];

  getConfig() {
    return {
      shippingZones: SHIPPING_ZONES,
      carriers: [
        { id: 'standard' as ShippingCarrierId, label: 'Giao hàng tiêu chuẩn (2-3 ngày)' },
        { id: 'express' as ShippingCarrierId, label: 'Giao hàng nhanh (Trong ngày)' },
      ],
      vouchers: SERVER_VOUCHERS.filter((v) => v.active),
    };
  }

  private resolveItems(items: QuoteRequestDto['items']) {
    const resolved: { product: ServerProduct; quantity: number }[] = [];
    for (const item of items) {
      if (!item || typeof item.quantity !== 'number' || item.quantity <= 0) {
        continue;
      }
      const product = SERVER_PRODUCTS.find((p) => p.id === item.productId);
      if (!product) {
        throw new BadRequestException(`Sản phẩm không tồn tại: ${item.productId}`);
      }
      resolved.push({ product, quantity: Math.floor(item.quantity) });
    }
    return resolved;
  }

  private evaluateVoucher(
    voucher: ServerVoucher,
    discountedSubtotal: number,
    categories: string[],
    rawShippingFee: number,
    now: Date,
  ): { eligible: boolean; discount: number; reason: string } {
    if (!voucher.active) {
      return { eligible: false, discount: 0, reason: 'Voucher đã ngưng hoạt động.' };
    }
    if (new Date(voucher.expiresAt).getTime() < now.getTime()) {
      return { eligible: false, discount: 0, reason: 'Voucher đã hết hạn sử dụng.' };
    }
    if (discountedSubtotal < voucher.minOrderValue) {
      return {
        eligible: false,
        discount: 0,
        reason: `Chưa đạt đơn tối thiểu ${voucher.minOrderValue.toLocaleString('vi-VN')}đ.`,
      };
    }
    if (
      voucher.applicableCategories !== 'ALL' &&
      !categories.every((cat) => voucher.applicableCategories.includes(cat))
    ) {
      return {
        eligible: false,
        discount: 0,
        reason: 'Voucher không áp dụng cho danh mục sản phẩm này.',
      };
    }

    if (voucher.type === 'FIXED') {
      return {
        eligible: true,
        discount: Math.min(voucher.value, discountedSubtotal),
        reason: `Áp dụng mã ${voucher.code}`,
      };
    }
    if (voucher.type === 'PERCENT') {
      const raw = Math.round((discountedSubtotal * voucher.value) / 100);
      const capped = voucher.maxDiscount ? Math.min(raw, voucher.maxDiscount) : raw;
      return {
        eligible: true,
        discount: Math.min(capped, discountedSubtotal),
        reason: `Áp dụng mã ${voucher.code} (-${voucher.value}%)`,
      };
    }
    // FREE_SHIP
    return {
      eligible: true,
      discount: Math.min(voucher.value, rawShippingFee),
      reason: `Áp dụng mã miễn phí vận chuyển ${voucher.code}`,
    };
  }

  calculateQuote(dto: QuoteRequestDto, now = new Date()): PriceBreakdown {
    const resolved = this.resolveItems(dto.items ?? []);
    if (resolved.length === 0) {
      return {
        baseTotal: 0,
        productDiscountTotal: 0,
        discountedSubtotal: 0,
        voucherCode: null,
        voucherDiscount: 0,
        voucherReason: 'Chưa có sản phẩm nào được chọn.',
        shippingFee: 0,
        rawShippingFee: 0,
        shippingIsEstimated: !dto.shippingZoneId,
        freeShippingApplied: false,
        shippingNote: dto.shippingZoneId
          ? 'Chưa có sản phẩm'
          : 'Vui lòng chọn địa chỉ nhận hàng để tính phí vận chuyển chính xác.',
        finalTotal: 0,
      };
    }

    const baseTotal = resolved.reduce(
      (sum, { product, quantity }) => sum + product.basePrice * quantity,
      0,
    );
    const discountedSubtotal = resolved.reduce(
      (sum, { product, quantity }) => sum + product.salePrice * quantity,
      0,
    );
    const productDiscountTotal = Math.max(0, baseTotal - discountedSubtotal);
    const categories = resolved.map((r) => r.product.category);

    // Shipping calculation
    const carrier: ShippingCarrierId = dto.carrier === 'express' ? 'express' : 'standard';
    const zone = dto.shippingZoneId
      ? SHIPPING_ZONES.find((z) => z.id === dto.shippingZoneId) ?? null
      : null;

    const shippingIsEstimated = !zone;
    let rawShippingFee = zone
      ? carrier === 'express'
        ? zone.expressFee
        : zone.standardFee
      : DEFAULT_ESTIMATED_SHIPPING_FEE;

    let freeShippingApplied = false;
    let shippingNote = zone
      ? `${zone.label} • ${carrier === 'express' ? 'Giao nhanh' : 'Giao tiêu chuẩn'}`
      : 'Phí vận chuyển tạm tính (chưa chọn địa chỉ nhận hàng)';

    if (zone && discountedSubtotal >= zone.freeShipThreshold && carrier === 'standard') {
      rawShippingFee = 0;
      freeShippingApplied = true;
      shippingNote = `Miễn phí vận chuyển (đơn từ ${zone.freeShipThreshold.toLocaleString('vi-VN')}đ)`;
    }

    // Voucher evaluation — NEVER auto-deduct ineligible vouchers
    let appliedVoucherCode: string | null = null;
    let voucherDiscount = 0;
    let voucherReason = 'Chưa áp dụng mã giảm giá.';
    let effectiveShippingFee = rawShippingFee;

    const requestedCode = dto.voucherCode?.trim().toUpperCase() || null;

    if (requestedCode) {
      const found = SERVER_VOUCHERS.find((v) => v.code === requestedCode);
      if (!found) {
        voucherReason = `Mã ${requestedCode} không tồn tại.`;
      } else {
        const evalRes = this.evaluateVoucher(
          found,
          discountedSubtotal,
          categories,
          rawShippingFee,
          now,
        );
        if (evalRes.eligible) {
          appliedVoucherCode = found.code;
          voucherReason = evalRes.reason;
          if (found.type === 'FREE_SHIP') {
            effectiveShippingFee = Math.max(0, rawShippingFee - evalRes.discount);
            voucherDiscount = evalRes.discount;
            if (effectiveShippingFee === 0) {
              freeShippingApplied = true;
              shippingNote = `Miễn phí vận chuyển (áp mã ${found.code})`;
            }
          } else {
            voucherDiscount = evalRes.discount;
          }
        } else {
          voucherReason = evalRes.reason;
        }
      }
    } else if (dto.autoBestVoucher) {
      // Pick single highest-value eligible voucher (non-combinable rule)
      let best: { voucher: ServerVoucher; discount: number; reason: string } | null = null;
      for (const v of SERVER_VOUCHERS) {
        const evalRes = this.evaluateVoucher(
          v,
          discountedSubtotal,
          categories,
          rawShippingFee,
          now,
        );
        if (!evalRes.eligible) continue;
        if (
          !best ||
          evalRes.discount > best.discount ||
          (evalRes.discount === best.discount && v.priority > best.voucher.priority)
        ) {
          best = { voucher: v, discount: evalRes.discount, reason: evalRes.reason };
        }
      }
      if (best) {
        appliedVoucherCode = best.voucher.code;
        voucherReason = best.reason;
        voucherDiscount = best.discount;
        if (best.voucher.type === 'FREE_SHIP') {
          effectiveShippingFee = Math.max(0, rawShippingFee - best.discount);
          if (effectiveShippingFee === 0) {
            freeShippingApplied = true;
            shippingNote = `Miễn phí vận chuyển (áp mã ${best.voucher.code})`;
          }
        }
      }
    }

    // Final total: discountedSubtotal + rawShippingFee - voucherDiscount (never < 0)
    // Note: if voucher is FREE_SHIP, effectiveShippingFee already deducted voucherDiscount,
    // so avoid double-deducting.
    const productVoucherDeduction =
      appliedVoucherCode &&
      SERVER_VOUCHERS.find((v) => v.code === appliedVoucherCode)?.type === 'FREE_SHIP'
        ? 0
        : voucherDiscount;

    const finalTotal =
      Math.max(0, discountedSubtotal - productVoucherDeduction) + effectiveShippingFee;

    return {
      baseTotal,
      productDiscountTotal,
      discountedSubtotal,
      voucherCode: appliedVoucherCode,
      voucherDiscount,
      voucherReason,
      shippingFee: effectiveShippingFee,
      rawShippingFee,
      shippingIsEstimated,
      freeShippingApplied,
      shippingNote,
      finalTotal,
    };
  }

  quoteProducts(params: {
    productIds?: string[];
    voucherCode?: string | null;
    shippingZoneId?: string | null;
    carrier?: ShippingCarrierId;
  }): ProductQuoteResult[] {
    const ids =
      params.productIds && params.productIds.length > 0
        ? params.productIds
        : SERVER_PRODUCTS.map((p) => p.id);

    return ids.map((productId) => ({
      productId,
      breakdown: this.calculateQuote({
        items: [{ productId, quantity: 1 }],
        voucherCode: params.voucherCode ?? null,
        shippingZoneId: params.shippingZoneId ?? null,
        carrier: params.carrier ?? 'standard',
      }),
    }));
  }

  createVerifiedOrder(dto: QuoteRequestDto): VerifiedOrderRecord {
    const resolved = this.resolveItems(dto.items ?? []);
    if (resolved.length === 0) {
      throw new BadRequestException('Đơn hàng phải có ít nhất 1 sản phẩm.');
    }

    // Recompute 100% on backend from server catalog & rules
    const pricingSnapshot = this.calculateQuote(dto);

    const record: VerifiedOrderRecord = {
      orderId: `PJ-${Date.now()}`,
      createdAt: new Date().toISOString(),
      shippingZoneId: dto.shippingZoneId ?? null,
      carrier: dto.carrier === 'express' ? 'express' : 'standard',
      items: resolved.map(({ product, quantity }) => ({
        productId: product.id,
        name: product.name,
        quantity,
        unitBasePrice: product.basePrice,
        unitSalePrice: product.salePrice,
        lineTotal: product.salePrice * quantity,
      })),
      pricingSnapshot,
    };

    this.orders.unshift(record);
    return record;
  }

  listOrders(): VerifiedOrderRecord[] {
    return this.orders;
  }
}
