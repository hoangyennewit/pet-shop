import { PaymentMethod, PaymentStatus } from '../entities/payment.enums.js';
import { PaymentInstruction } from './payment-instruction.interface.js';

export interface PaymentInfoView {
  paymentId: string;
  orderId: string;
  orderCode: string;
  method: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  paidAt: Date | null;
  instruction: PaymentInstruction | null;
}