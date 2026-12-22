import { PaymentMethod, PaymentStatus } from '../entities/payment.enums.js';

export interface PaymentRow {
  id: string;
  orderId: string;
  orderCode: string;
  orderStatus: string;
  userId: string;
  method: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  transactionId: string | null;
  paidAt: Date | null;
}