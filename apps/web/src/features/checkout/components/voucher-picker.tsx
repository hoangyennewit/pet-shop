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

const GROUPS: { scope: VoucherScope; key: keyof SelectedVouchers; label: string }[] = [
  { scope: 'SHOP', key: 'shop', label: 'Voucher của shop' },
  { scope: 'SYSTEM', key: 'system', label: 'Voucher của hệ thống' },
  { scope: 'SHIPPING', key: 'shipping', label: 'Voucher vận chuyển' },
];

export function VoucherPicker({ vouchers, selected, subtotal, onChange }: Props) {
  return (
    <div className="space-y-3">
      {GROUPS.map(({ scope, key, label }) => {
        const options = vouchers.filter((v) => v.scope === scope);
        if (options.length === 0) return null;
        const id = `voucher-${key}`;

        return (
          <div key={key}>
            <label htmlFor={id} className="mb-1 block text-sm font-semibold text-[#12224b]">
              {label}
            </label>
            <select
              id={id}
              value={selected[key]?.id ?? ''}
              onChange={(e) => {
                const voucher = options.find((v) => v.id === e.target.value) ?? null;
                const next: SelectedVouchers = voucher
                  ? { shop: null, system: null, shipping: null }
                  : { ...selected };
                next[key] = voucher;
                onChange(next);
              }}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#12224b]"
            >
              <option value="">Không dùng</option>
              {options.map((v) => (
                <option key={v.id} value={v.id} disabled={!isEligible(v, subtotal)}>
                  {v.title}
                  {v.minOrder && !isEligible(v, subtotal) ? ` (đơn từ ${formatPrice(v.minOrder)})` : ''}
                </option>
              ))}
            </select>
          </div>
        );
      })}
      <p className="text-xs text-slate-500">Mỗi đơn hàng chỉ áp dụng một mã giảm giá.</p>
    </div>
  );
}