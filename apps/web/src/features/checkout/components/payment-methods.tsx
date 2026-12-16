'use client';

import { PAYMENT_OPTIONS } from '../constants';
import type { PaymentMethod } from '../types';

interface Props {
  value: PaymentMethod;
  onChange: (m: PaymentMethod) => void;
}

export function PaymentMethods({ value, onChange }: Props) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-bold text-[#12224b]">Phương thức thanh toán</legend>
      {PAYMENT_OPTIONS.map((o) => (
        <label
          key={o.id}
          className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 has-[:checked]:border-[#12224b] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#12224b]"
        >
          <input
            type="radio"
            name="payment"
            value={o.id}
            checked={value === o.id}
            onChange={() => onChange(o.id)}
            className="mt-1 accent-[#e8260a]"
          />
          <span>
            <span className="block text-sm font-semibold text-[#12224b]">{o.label}</span>
            <span className="block text-xs text-slate-500">{o.hint}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}