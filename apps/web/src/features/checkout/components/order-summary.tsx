'use client';

import type { CartItem, SelectedVouchers, Voucher } from '../types';
import type { calcTotals } from '../utils/calc-totals';
import { formatPrice } from '../utils/format-price';
import { VoucherPicker } from './voucher-picker';

interface Props {
  items: CartItem[];
  vouchers: Voucher[];
  selected: SelectedVouchers;
  onVoucherChange: (next: SelectedVouchers) => void;
  totals: ReturnType<typeof calcTotals>;
}

function Row({ label, value, discount }: { label: string; value: number; discount?: boolean }) {
  return (
    <div className="flex justify-between py-1.5 text-sm">
      <dt className="text-slate-600">{label}</dt>
      <dd className={discount ? 'text-green-700' : 'text-[#12224b]'}>
        {discount ? '−' : ''}
        {formatPrice(value)}
      </dd>
    </div>
  );
}

export function OrderSummary({ items, vouchers, selected, onVoucherChange, totals }: Props) {
  return (
    <div>
      <h2 className="text-lg font-bold text-[#12224b]">Đơn hàng của bạn</h2>

      <ul className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
        {items.map((i) => (
          <li key={i.productId} className="flex justify-between gap-4 py-3 text-sm">
            <div>
              <p className="font-medium text-[#12224b]">{i.name}</p>
              <p className="text-slate-500">Số lượng: {i.quantity}</p>
            </div>
            <p className="shrink-0 text-right text-[#12224b]">
              {formatPrice(i.unitPrice)}
              <span className="block text-xs text-slate-500">/ sản phẩm</span>
            </p>
          </li>
        ))}
      </ul>

      <div className="mt-4">
        <VoucherPicker vouchers={vouchers} selected={selected} subtotal={totals.subtotal} onChange={onVoucherChange} />
      </div>

      <dl className="mt-4 border-t border-slate-200 pt-2">
        <Row label="Tạm tính" value={totals.subtotal} />
        {totals.shopDiscount > 0 && <Row label="Giảm giá của shop" value={totals.shopDiscount} discount />}
        {totals.systemDiscount > 0 && <Row label="Giảm giá của hệ thống" value={totals.systemDiscount} discount />}
        <Row label="Phí giao hàng" value={totals.shippingFee} />
        {totals.shippingDiscount > 0 && <Row label="Giảm phí giao hàng" value={totals.shippingDiscount} discount />}
        <div className="mt-1 flex justify-between border-t border-slate-200 pt-3">
          <dt className="font-bold text-[#12224b]">Tổng</dt>
          <dd className="text-lg font-bold text-[#12224b]">{formatPrice(totals.total)}</dd>
        </div>
      </dl>
    </div>
  );
}