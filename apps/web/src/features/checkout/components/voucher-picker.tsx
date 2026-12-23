'use client';

import type { SelectedVouchers, Voucher, VoucherScope } from '../types';
import { isEligible } from '../utils/calc-totals';
import { formatPrice } from '../utils/format-price';

interface Props {
  vouchers: Voucher[];
  selected: SelectedVouchers;
  subtotal: number;
  onChange: (next: SelectedVouchers) => void;
}

const KEY_BY_SCOPE: Record<VoucherScope, keyof SelectedVouchers> = {
  SHOP: 'shop',
  SYSTEM: 'system',
  SHIPPING: 'shipping',
};

export function VoucherPicker({ vouchers, selected, subtotal, onChange }: Props) {
  const selectedVoucher = selected.shop ?? selected.system ?? selected.shipping;

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="checkout-voucher" className="mb-1 block text-sm font-semibold text-[#12224b]">
          Mã giảm giá
        </label>
        <select
          id="checkout-voucher"
          value={selectedVoucher?.id ?? ''}
          disabled={vouchers.length === 0}
          onChange={(e) => {
            const voucher = vouchers.find((v) => v.id === e.target.value);
            const next: SelectedVouchers = { shop: null, system: null, shipping: null };
            if (voucher) next[KEY_BY_SCOPE[voucher.scope]] = voucher;
            onChange(next);
          }}
          className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#12224b] disabled:bg-slate-100"
        >
          <option value="">
            {vouchers.length > 0 ? 'Không dùng mã' : 'Chưa có mã giảm giá khả dụng'}
          </option>
          {vouchers.map((v) => (
            <option key={v.id} value={v.id} disabled={!isEligible(v, subtotal)}>
              {v.code} — {v.title}
              {v.minOrder && !isEligible(v, subtotal) ? ` (đơn từ ${formatPrice(v.minOrder)})` : ''}
            </option>
          ))}
        </select>
      </div>
      <p className="text-xs text-slate-500">Mỗi đơn hàng chỉ áp dụng một mã giảm giá.</p>
    </div>
  );
}