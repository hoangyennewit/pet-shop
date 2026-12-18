import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { badRequest, tooMany } from '../../common/errors.js';
import { getEnv } from '../../config/env.js';
import { OtpCode, type User } from '../../database/entities.js';
import { MailService } from '../mail/mail.service.js';
import {
  OTP_RESEND_COOLDOWN_SECONDS,
  OTP_TTL_MS,
  checkBeforeVerify,
  decideResend,
  generateOtp,
  hashOtp,
  otpMatches,
} from './otp.policy.js';

/** verify = xác thực email khi đăng ký; reset = đặt lại mật khẩu (chỉ khác nội dung email). */
export type OtpPurpose = 'verify' | 'reset';

export interface OtpIssued {
  otpExpiresAt: Date;
  resendAfter: number;
}

export type IssueResult = ({ sent: true } & OtpIssued) | { sent: false; retryAfter: number; otpExpiresAt: Date | null };

@Injectable()
export class OtpService {
  constructor(
    @InjectRepository(OtpCode) private readonly repo: Repository<OtpCode>,
    @Inject(MailService) private readonly mail: MailService,
  ) {}

  /** Tạo mã mới (thay mã cũ), áp dụng giới hạn gửi lại, rồi gửi email. */
  async issue(user: Pick<User, 'id' | 'email' | 'fullName'>, now = new Date(), purpose: OtpPurpose = 'verify'): Promise<IssueResult> {
    const existing = await this.repo.findOne({ where: { userId: user.id } });
    const decision = decideResend(existing, now);
    if (!decision.ok) return { sent: false, retryAfter: decision.retryAfter, otpExpiresAt: existing?.expiresAt ?? null };

    const code = generateOtp();
    const expiresAt = new Date(now.getTime() + OTP_TTL_MS);
    await this.repo.upsert(
      {
        userId: user.id,
        codeHash: hashOtp(getEnv().otpSecret, user.id, code),
        expiresAt,
        attempts: 0,
        lastSentAt: now,
        windowStartedAt: decision.windowStartedAt,
        sentInWindow: decision.sentInWindow,
      },
      ['userId'],
    );
    // Gửi nền: SMTP chậm không được làm chậm/hỏng request; lỗi đã được MailService ghi log.
    void (purpose === 'reset' ? this.mail.sendResetOtp(user.email, user.fullName, code) : this.mail.sendOtp(user.email, user.fullName, code));
    return { sent: true, otpExpiresAt: expiresAt, resendAfter: OTP_RESEND_COOLDOWN_SECONDS };
  }

  /** Ném OTP_* nếu không hợp lệ; thành công thì xóa mã (dùng một lần). */
  async verify(userId: string, code: string, now = new Date()): Promise<void> {
    const row = await this.repo.findOne({ where: { userId } });
    if (!row) throw badRequest('OTP_INVALID', 'Mã OTP không đúng hoặc đã hết hạn');

    const pre = checkBeforeVerify(row, now);
    if (pre === 'too_many_attempts') {
      throw tooMany('OTP_TOO_MANY_ATTEMPTS', 'Bạn đã nhập sai quá nhiều lần, vui lòng yêu cầu gửi lại mã mới');
    }
    if (pre === 'expired') throw badRequest('OTP_EXPIRED', 'Mã OTP đã hết hạn, vui lòng yêu cầu gửi lại');

    if (!otpMatches(getEnv().otpSecret, userId, code, row.codeHash)) {
      await this.repo.increment({ id: row.id }, 'attempts', 1);
      throw badRequest('OTP_INVALID', 'Mã OTP không đúng hoặc đã hết hạn');
    }
    // Xóa có điều kiện để hai request song song không cùng dùng một mã.
    const res = await this.repo.delete({ id: row.id, codeHash: row.codeHash });
    if (!res.affected) throw badRequest('OTP_INVALID', 'Mã OTP không đúng hoặc đã hết hạn');
  }
}
