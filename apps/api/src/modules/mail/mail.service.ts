import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';
import { getEnv } from '../../config/env.js';
import { orderUpdateEmail, otpEmail, passwordChangedEmail, resetPasswordEmail } from './mail.templates.js';

export const OTP_TTL_MINUTES = 10;

/** Gửi email best-effort: lỗi chỉ được ghi log, không làm hỏng request chính. */
@Injectable()
export class MailService implements OnModuleDestroy {
  private readonly logger = new Logger(MailService.name);
  private transporter?: Transporter;

  private get transport(): Transporter {
    if (!this.transporter) {
      const { smtp } = getEnv();
      this.transporter = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.port === 465,
        auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined,
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 10000,
      });
    }
    return this.transporter;
  }

  async sendOtp(to: string, fullName: string, otp: string): Promise<void> {
    await this.send(to, otpEmail(fullName, otp, OTP_TTL_MINUTES), 'otp');
  }

  async sendResetOtp(to: string, fullName: string, otp: string): Promise<void> {
    await this.send(to, resetPasswordEmail(fullName, otp, OTP_TTL_MINUTES), 'reset-otp');
  }

  async sendPasswordChanged(to: string, fullName: string): Promise<void> {
    await this.send(to, passwordChangedEmail(fullName), 'password-changed');
  }

  async sendOrderUpdate(to: string, p: { fullName: string; code: string; title: string; body: string; orderId: string }): Promise<void> {
    const link = `${getEnv().webOrigin}/account/orders/${p.orderId}`;
    await this.send(to, orderUpdateEmail({ ...p, link }), 'order-update');
  }

  private async send(to: string, mail: { subject: string; html: string; text: string }, kind: string): Promise<void> {
    try {
      await this.transport.sendMail({ from: getEnv().mailFrom, to, ...mail });
    } catch (err) {
      // Không ghi OTP/nội dung thư vào log.
      this.logger.error(`Gửi email '${kind}' thất bại: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  onModuleDestroy(): void {
    this.transporter?.close();
  }
}
