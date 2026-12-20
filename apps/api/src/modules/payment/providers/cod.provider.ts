import { Injectable } from '@nestjs/common';
import { PaymentMethod } from '../entities/payment.enums.js';
import { PaymentInstruction, PaymentProvider, PaymentRow } from '../interfaces/index.js';

@Injectable()
export class CodProvider implements PaymentProvider {
  readonly method = PaymentMethod.COD;

  buildInstruction(payment: PaymentRow): PaymentInstruction {
    return { method: this.method, amount: payment.amount };
  }
}