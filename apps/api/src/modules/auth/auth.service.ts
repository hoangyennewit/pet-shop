import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, LessThan, Repository } from 'typeorm';
import type {
  AuthResponse,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  RegisterResponse,
  ResendOtpInput,
  ResetPasswordInput,
  VerifyOtpInput,
} from '@pet-shop/shared';
import { AppError, badRequest, forbidden, tooMany, unauthorized } from '../../common/errors.js';
import { ACCESS_TOKEN_TTL_SECONDS, signAccessToken } from '../../common/utils/jwt.js';
import { burnPasswordCheck, hashPassword, verifyPassword } from '../../common/utils/password.js';
import { randomToken, sha256Hex } from '../../common/utils/crypto.js';
import { randomUUID } from 'node:crypto';
import { RefreshToken, User } from '../../database/entities.js';
import { toUserDto } from '../user/user.mapper.js';
import { afterFailedLogin, isLocked, lockRetryAfterSeconds } from './lockout.policy.js';
import { OtpService } from './otp.service.js';
import { GoogleVerifier } from './google.verifier.js';
import { OTP_RESEND_COOLDOWN_SECONDS, OTP_TTL_MS } from './otp.policy.js';
import { MailService } from '../mail/mail.service.js';

export const REFRESH_TTL_MS = 7 * 24 * 60 * 60_000;
/** Cho phép dùng lại token vừa xoay vòng trong khoảng ngắn (hai tab/request song song) mà không coi là bị đánh cắp. */
export const REFRESH_REUSE_LEEWAY_MS = 10_000;

export interface Session {
  body: AuthResponse;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(RefreshToken) private readonly tokens: Repository<RefreshToken>,
    @Inject(OtpService) private readonly otp: OtpService,
    @Inject(MailService) private readonly mail: MailService,
    @Inject(GoogleVerifier) private readonly google: GoogleVerifier,
  ) {}

  async register(input: RegisterInput): Promise<RegisterResponse> {
    const existing = await this.users.findOne({ where: { email: input.email } });
    if (existing?.emailVerified) throw new AppError(409, 'EMAIL_TAKEN', 'Email này đã được đăng ký');

    const passwordHash = await hashPassword(input.password);
    let user: User;
    if (existing) {
      existing.fullName = input.fullName;
      existing.phone = input.phone ?? null;
      existing.passwordHash = passwordHash;
      user = await this.users.save(existing);
    } else {
      try {
        user = await this.users.save(
          this.users.create({ email: input.email, fullName: input.fullName, phone: input.phone ?? null, passwordHash, role: 'customer' }),
        );
      } catch (err) {
        if (isUniqueViolation(err)) throw new AppError(409, 'EMAIL_TAKEN', 'Email này đã được đăng ký');
        throw err;
      }
    }

    const res = await this.otp.issue(user);
    if (!res.sent) {
      throw tooMany('OTP_RESEND_TOO_SOON', 'Vui lòng chờ trước khi gửi lại mã OTP', { retryAfter: res.retryAfter });
    }
    return { email: user.email, otpExpiresAt: res.otpExpiresAt.toISOString(), resendAfter: res.resendAfter };
  }

  /** Luôn trả 200 với cùng một dạng phản hồi, dù email không tồn tại hay đã xác thực. */
  async resendOtp(input: ResendOtpInput): Promise<RegisterResponse> {
    const generic = (): RegisterResponse => ({
      email: input.email,
      otpExpiresAt: new Date(Date.now() + OTP_TTL_MS).toISOString(),
      resendAfter: OTP_RESEND_COOLDOWN_SECONDS,
    });
    const user = await this.users.findOne({ where: { email: input.email } });
    if (!user || user.emailVerified || !user.active) return generic();

    const res = await this.otp.issue(user);
    if (res.sent) return { email: user.email, otpExpiresAt: res.otpExpiresAt.toISOString(), resendAfter: res.resendAfter };
    return { email: user.email, otpExpiresAt: (res.otpExpiresAt ?? new Date(Date.now() + OTP_TTL_MS)).toISOString(), resendAfter: res.retryAfter };
  }

  /**
   * Quên mật khẩu: luôn trả 200 cùng một dạng phản hồi (không lộ email có tồn tại hay không).
   * Chỉ gửi OTP cho tài khoản đã xác thực email và đang hoạt động.
   */
  async forgotPassword(input: ForgotPasswordInput): Promise<RegisterResponse> {
    const generic = (): RegisterResponse => ({
      email: input.email,
      otpExpiresAt: new Date(Date.now() + OTP_TTL_MS).toISOString(),
      resendAfter: OTP_RESEND_COOLDOWN_SECONDS,
    });
    const user = await this.users.findOne({ where: { email: input.email } });
    if (!user || !user.emailVerified || !user.active) return generic();
    const res = await this.otp.issue(user, new Date(), 'reset');
    if (res.sent) return { email: user.email, otpExpiresAt: res.otpExpiresAt.toISOString(), resendAfter: res.resendAfter };
    return { email: user.email, otpExpiresAt: (res.otpExpiresAt ?? new Date(Date.now() + OTP_TTL_MS)).toISOString(), resendAfter: res.retryAfter };
  }

  /** Đặt lại mật khẩu bằng OTP; thu hồi mọi phiên cũ và mở khóa đăng nhập sai. */
  async resetPassword(input: ResetPasswordInput): Promise<void> {
    const user = await this.users.findOne({ where: { email: input.email } });
    if (!user || !user.emailVerified || !user.active) {
      await burnPasswordCheck(input.newPassword);
      throw badRequest('OTP_INVALID', 'Mã OTP không đúng hoặc đã hết hạn');
    }
    await this.otp.verify(user.id, input.otp);
    await this.users.update(
      { id: user.id },
      { passwordHash: await hashPassword(input.newPassword), failedLogins: 0, lockedUntil: null },
    );
    await this.revokeAllForUser(user.id);
    void this.mail.sendPasswordChanged(user.email, user.fullName);
  }

  async verifyOtp(input: VerifyOtpInput): Promise<Session> {
    const user = await this.users.findOne({ where: { email: input.email } });
    if (!user || user.emailVerified) throw badRequest('OTP_INVALID', 'Mã OTP không đúng hoặc đã hết hạn');
    if (!user.active) throw forbidden('ACCOUNT_DISABLED', 'Tài khoản đã bị khóa');
    await this.otp.verify(user.id, input.otp);
    user.emailVerified = true;
    await this.users.save(user);
    return this.issueSession(user);
  }

  async login(input: LoginInput): Promise<Session> {
    const now = new Date();
    const user = await this.users.findOne({ where: { email: input.email } });
    if (!user) {
      await burnPasswordCheck(input.password);
      throw invalidCredentials();
    }
    if (isLocked(user, now)) {
      throw tooMany('ACCOUNT_LOCKED', 'Tài khoản tạm thời bị khóa do đăng nhập sai nhiều lần, vui lòng thử lại sau', {
        retryAfter: lockRetryAfterSeconds(user, now),
      });
    }
    if (!(await verifyPassword(input.password, user.passwordHash))) {
      const next = afterFailedLogin(user, now);
      await this.users.update({ id: user.id }, { failedLogins: next.failedLogins, lockedUntil: next.lockedUntil });
      throw invalidCredentials();
    }
    if (user.failedLogins !== 0 || user.lockedUntil) {
      await this.users.update({ id: user.id }, { failedLogins: 0, lockedUntil: null });
    }
    if (!user.active) throw forbidden('ACCOUNT_DISABLED', 'Tài khoản đã bị khóa');
    if (!user.emailVerified) throw forbidden('EMAIL_NOT_VERIFIED', 'Email chưa được xác thực, vui lòng nhập mã OTP');
    return this.issueSession(user);
  }

  /** Đăng nhập Google: dùng liên kết cũ, hoặc nối vào tài khoản trùng email, hoặc tạo mới. */
  async googleLogin(idToken: string): Promise<Session> {
    const profile = await this.google.verify(idToken);
    let user =
      (await this.users.findOne({ where: { googleSub: profile.sub } })) ??
      (await this.users.findOne({ where: { email: profile.email } }));
    if (user && !user.active) throw forbidden('ACCOUNT_DISABLED', 'Tài khoản đã bị khóa');
    // Mật khẩu ngẫu nhiên không ai biết; muốn đăng nhập bằng mật khẩu thì dùng "Quên mật khẩu".
    const unusable = () => hashPassword(randomToken(32));
    if (!user) {
      user = await this.users.save(
        this.users.create({ email: profile.email, fullName: profile.fullName, phone: null, passwordHash: await unusable(), role: 'customer', emailVerified: true, googleSub: profile.sub }),
      );
    } else if (user.googleSub !== profile.sub) {
      if (!user.emailVerified) {
        // Chống chiếm tài khoản đăng ký trước bằng email người khác: bỏ mật khẩu và phiên cũ.
        user.passwordHash = await unusable();
        user.emailVerified = true;
        await this.revokeAllForUser(user.id);
      }
      user.googleSub = profile.sub;
      user = await this.users.save(user);
    }
    return this.issueSession(user);
  }

  async refresh(rawToken: string | undefined): Promise<Session> {
    if (!rawToken) throw invalidRefresh();
    const now = new Date();
    const row = await this.tokens.findOne({ where: { tokenHash: sha256Hex(rawToken) } });
    if (!row || row.expiresAt.getTime() <= now.getTime()) throw invalidRefresh();

    if (row.revokedAt) {
      const withinLeeway = row.rotated && now.getTime() - row.revokedAt.getTime() <= REFRESH_REUSE_LEEWAY_MS;
      if (!withinLeeway) {
        // Token cũ bị dùng lại → nghi bị đánh cắp: thu hồi cả chuỗi.
        await this.revokeFamily(row.familyId);
        throw invalidRefresh('REFRESH_TOKEN_REUSED');
      }
    } else {
      // Thu hồi nguyên tử; nếu request song song đã thu hồi trước thì coi như trong khoảng leeway.
      await this.tokens.update({ id: row.id, revokedAt: IsNull() }, { revokedAt: now, rotated: true });
    }

    const user = await this.users.findOne({ where: { id: row.userId } });
    if (!user || !user.active || !user.emailVerified) {
      await this.revokeFamily(row.familyId);
      throw invalidRefresh();
    }
    return this.issueSession(user, row.familyId);
  }

  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    await this.tokens.update({ tokenHash: sha256Hex(rawToken), revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  revokeAllForUser(userId: string): Promise<unknown> {
    return this.tokens.update({ userId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  private revokeFamily(familyId: string): Promise<unknown> {
    return this.tokens.update({ familyId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  private async issueSession(user: User, familyId: string = randomUUID()): Promise<Session> {
    const refreshToken = randomToken(32);
    await this.tokens.insert({
      userId: user.id,
      tokenHash: sha256Hex(refreshToken),
      familyId,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    });
    // Dọn token hết hạn của người dùng này.
    await this.tokens.delete({ userId: user.id, expiresAt: LessThan(new Date()) });
    const accessToken = await signAccessToken(user);
    return { refreshToken, body: { accessToken, expiresIn: ACCESS_TOKEN_TTL_SECONDS, user: toUserDto(user) } };
  }
}

const invalidCredentials = () => unauthorized('INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng');
const invalidRefresh = (code = 'INVALID_REFRESH_TOKEN') => unauthorized(code, 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');

function isUniqueViolation(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { driverError?: { code?: string } }).driverError?.code === '23505';
}
