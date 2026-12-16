'use client';

import type { AddressForm } from '../types';
import type { AddressErrors } from '../utils/validate-address';

interface Props {
  value: AddressForm;
  errors: AddressErrors;
  onChange: (patch: Partial<AddressForm>) => void;
  hasSavedAddress: boolean;
  isDefault: boolean;
  saving: boolean;
  onSetDefault: () => void;
}

const FIELDS: {
  key: keyof AddressForm;
  label: string;
  placeholder: string;
  type: string;
  autoComplete: string;
}[] = [
  { key: 'fullName', label: 'Họ tên', placeholder: 'Nhập họ và tên', type: 'text', autoComplete: 'name' },
  { key: 'address', label: 'Địa chỉ giao hàng', placeholder: 'Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành', type: 'text', autoComplete: 'street-address' },
  { key: 'phone', label: 'Số điện thoại', placeholder: 'Ví dụ: 0912345678', type: 'tel', autoComplete: 'tel' },
  { key: 'email', label: 'Email', placeholder: 'Để nhận thông báo về đơn hàng', type: 'email', autoComplete: 'email' },
];

export function ShippingForm({ value, errors, onChange, hasSavedAddress, isDefault, saving, onSetDefault }: Props) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <h2 className="text-lg font-bold text-[#12224b]">Thông tin giao hàng</h2>
      {!hasSavedAddress && (
        <p className="mt-1 text-sm text-slate-500">Bạn chưa có địa chỉ giao hàng. Nhập địa chỉ bên dưới để tiếp tục.</p>
      )}

      <div className="mt-5 space-y-4">
        {FIELDS.map((f) => {
          const id = `checkout-${f.key}`;
          const error = errors[f.key];
          return (
            <div key={f.key}>
              <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-[#12224b]">
                {f.label} <span className="text-red-600">*</span>
              </label>
              <input
                id={id}
                type={f.type}
                autoComplete={f.autoComplete}
                placeholder={f.placeholder}
                value={value[f.key]}
                onChange={(e) => onChange({ [f.key]: e.target.value })}
                aria-invalid={!!error}
                aria-describedby={error ? `${id}-error` : undefined}
                className="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#12224b] aria-invalid:border-red-500"
              />
              {error && (
                <p id={`${id}-error`} className="mt-1 text-sm text-red-600">
                  {error}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onSetDefault}
        disabled={saving || isDefault}
        className="mt-5 rounded-xl border border-[#12224b] px-4 py-2.5 text-sm font-semibold text-[#12224b] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-[#12224b] outline-none"
      >
        {isDefault ? 'Đây là địa chỉ mặc định' : saving ? 'Đang lưu...' : 'Đặt làm địa chỉ mặc định'}
      </button>
    </section>
  );
}
