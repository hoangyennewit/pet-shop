import type { CartItem, SelectedVouchers, Voucher } from '../types';

function discountOf(v: Voucher | null, base: number, subtotal: number): number {
  if (!v || base <= 0 || subtotal < (v.minOrder ?? 0)) return 0;
  const raw =
    v.discountType === 'PERCENT'
      ? Math.floor((base * v.value) / 100)
      : v.discountType === 'FREE_SHIP'
        ? base
        : v.value;
  const capped = v.maxDiscount !== undefined ? Math.min(raw, v.maxDiscount) : raw;
  return Math.min(capped, base);
}

export function isEligible(v: Voucher, subtotal: number) {
  return subtotal >= (v.minOrder ?? 0);
}

export function calcTotals(items: CartItem[], shippingFee: number, sel: SelectedVouchers) {
  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const shopDiscount = discountOf(sel.shop, subtotal, subtotal);
  const systemDiscount = discountOf(sel.system, subtotal - shopDiscount, subtotal);
  const shippingDiscount = discountOf(sel.shipping, shippingFee, subtotal);
  const total = subtotal - shopDiscount - systemDiscount + shippingFee - shippingDiscount;

  return { subtotal, shopDiscount, systemDiscount, shippingFee, shippingDiscount, total };
}