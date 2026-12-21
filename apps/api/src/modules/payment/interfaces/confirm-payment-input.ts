import { PaymentMethod } from '../entities/payment.enums.js';

/** Dữ liệu chung để xác nhận một khoản thanh toán đã nhận, dùng cho mọi cổng thanh toán. */
export interface ConfirmPaymentInput {
  method: PaymentMethod;
  orderCode: string;
  /** Mã giao dịch dùng để chống xử lý trùng. */
  transactionId: string;
  /** Số tiền đã nhận, đơn vị VND. */
  amount: number;
  /** Dữ liệu gốc từ cổng thanh toán, lưu để đối soát. */
  raw: Record<string, unknown>;
}