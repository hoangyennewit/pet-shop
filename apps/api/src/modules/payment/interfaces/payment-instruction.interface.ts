import { PaymentMethod } from '../entities/payment.enums.js';

export interface PaymentInstruction {
  method: PaymentMethod;
  amount: number;
  qrUrl?: string;
  bankId?: string;
  accountNo?: string;
  accountName?: string;
  transferContent?: string;
}