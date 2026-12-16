import type { AddressForm } from '../types';

export type AddressErrors = Partial<Record<keyof AddressForm, string>>;

export function validateAddress(a: AddressForm): AddressErrors {
  const e: AddressErrors = {};
  if (!a.fullName.trim()) e.fullName = 'Nhập họ và tên người nhận';
  if (!a.address.trim()) e.address = 'Nhập địa chỉ giao hàng';
  if (!/^(0|\+84)\d{9}$/.test(a.phone.trim())) e.phone = 'Số điện thoại không hợp lệ';
  if (!/^\S+@\S+\.\S+$/.test(a.email.trim())) e.email = 'Email không hợp lệ';
  return e;
}