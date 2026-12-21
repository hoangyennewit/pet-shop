import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaymentMethod } from '../entities/payment.enums.js';
import { PaymentInstruction, PaymentProvider, PaymentRow } from '../interfaces/index.js';

/** Chuyển khoản QR: dựng ảnh VietQR từ tài khoản của shop, nội dung là mã đơn. */
@Injectable()
export class BankQrProvider implements PaymentProvider {
  readonly method = PaymentMethod.BANK_TRANSFER;

  constructor(private readonly config: ConfigService) {}

  buildInstruction(payment: PaymentRow): PaymentInstruction {
    const bankId = this.setting('BANK_ID'); // ví dụ: vietinbank, MBBank hoặc mã BIN
    const accountNo = this.setting('BANK_ACCOUNT_NO');
    const accountName = this.setting('BANK_ACCOUNT_NAME');
    const template = this.config.get<string>('BANK_QR_TEMPLATE') ?? 'compact2';

    const query = new URLSearchParams({
      amount: String(Math.round(payment.amount)),
      addInfo: payment.orderCode,
      accountName,
    });
    return {
      method: this.method,
      amount: payment.amount,
      qrUrl: `https://img.vietqr.io/image/${bankId}-${accountNo}-${template}.png?${query}`,
      bankId,
      accountNo,
      accountName,
      transferContent: payment.orderCode,
    };
  }

  private setting(key: string) {
    const value = this.config.get<string>(key);
    if (!value) {
      throw new ServiceUnavailableException('Chưa cấu hình tài khoản nhận chuyển khoản');
    }
    return value;
  }
}