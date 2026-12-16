import type { PaymentMethod } from './types';

export const PAYMENT_OPTIONS: { id: PaymentMethod; label: string; hint: string }[] = [
  { id: 'COD', label: 'Thanh toán khi nhận hàng', hint: 'Trả tiền mặt cho người giao hàng' },
  { id: 'QR', label: 'Chuyển khoản bằng mã QR', hint: 'Quét mã bằng app ngân hàng' },
  { id: 'MOMO', label: 'Ví MoMo', hint: 'Chuyển sang MoMo để thanh toán' },
  { id: 'ZALOPAY', label: 'ZaloPay', hint: 'Chuyển sang ZaloPay để thanh toán' },
];