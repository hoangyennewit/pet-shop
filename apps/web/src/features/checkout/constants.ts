import type { PaymentMethod } from './types';

export const PAYMENT_OPTIONS: { id: PaymentMethod; label: string; hint: string }[] = [
  { id: 'COD', label: 'Thanh toán khi nhận hàng', hint: 'Trả tiền mặt cho người giao hàng' },
  { id: 'BANK_TRANSFER', label: 'Chuyển khoản ngân hàng', hint: 'Quét mã QR hoặc chuyển khoản theo thông tin đơn hàng' },
  { id: 'ZALOPAY', label: 'ZaloPay', hint: 'Chuyển sang ZaloPay để thanh toán' },
];