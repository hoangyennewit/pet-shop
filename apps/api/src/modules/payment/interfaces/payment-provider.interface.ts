import { PaymentMethod } from '../entities/payment.enums.js';
import { PaymentInstruction } from './payment-instruction.interface.js';
import { PaymentRow } from './payment-row.interface.js';

export interface PaymentProvider {
  readonly method: PaymentMethod;
  buildInstruction(payment: PaymentRow): PaymentInstruction;
}