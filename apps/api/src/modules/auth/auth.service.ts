import { Inject, Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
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
import { OTP_RESEND_COOLDOWN_SECONDS, OTP_TTL_MS } from './otp.policy.js';
import { MailService } from '../mail/mail.service.js';

// Các thành phần riêng của HEAD: giữ luồng xác minh bằng token/link.
import { AUTH_MESSAGES, VerificationTokenType } from './auth.constants.js';
import type { ChangePasswordDto } from './dto/change-password.dto.js';
import type { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import type { ResetPasswordDto } from './dto/reset-password.dto.js';
import {
  AUTH_EVENTS,
  EmailVerificationRequestedEvent,
  PasswordResetRequestedEvent,
} from './events/auth.event.js';
import { PasswordService } from './providers/password.service.js';
import { TokenService } from './providers/token.service.js';

export const REFRESH_TTL_MS = 7 * 24 * 60 * 60_000;
/** Cho phép dùng lại token vừa xoay vòng trong khoảng ngắn (hai tab/request song song) mà không coi là bị đánh cắp. */
export const REFRESH_REUSE_LEEWAY_MS = 10_000;

export interface Session {
  body: AuthResponse;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(RefreshToken) private readonly tokens: Repository<RefreshToken>,
    @Inject(OtpService) private readonly otp: OtpService,
    @Inject(MailService) private readonly mail: MailService,
    @Inject(PasswordService) private readonly passwordService: PasswordService,
    @Inject(TokenService) private readonly tokenService: TokenService,
    @Inject(EventEmitter2) private readonly eventEmitter: EventEmitter2,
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
    // Cùng quy tắc mật khẩu cho mọi input, không tiết lộ user tồn tại.
    this.passwordService.assertStrong(input.newPassword);
    const user = await this.users.findOne({ where: { email: input.email } });
    if (!user || !user.emailVerified || !user.active) {
      await burnPasswordCheck(input.newPassword);
      throw badRequest('OTP_INVALID', 'Mã OTP không đúng hoặc đã hết hạn');
    }
    await this.otp.verify(user.id, input.otp);
    await this.updatePasswordAndRevokeSessions(user, input.newPassword);
  }

  // ────────── Luồng xác thực bằng token/link từ HEAD ──────────
  // Tách tên các phương thức quên/đặt lại mật khẩu dùng link để không
  // thay đổi hợp đồng OTP của AuthController hiện tại.

  async verifyEmail(token: string): Promise<void> {
    const userId = await this.tokenService.consumeVerificationToken(
      token,
      VerificationTokenType.EMAIL_VERIFY,
    );
    await this.users.update({ id: userId }, { emailVerified: true });
  }

  /** Phản hồi không tiết lộ email có tồn tại hay đã xác thực hay không. */
  async resendVerification(email: string): Promise<void> {
    const user = await this.users.findOne({ where: { email } });
    if (!user || !user.active || user.emailVerified) return;
    await this.sendVerificationEmail(user);
  }

  /** Luồng quên mật khẩu qua link xác thực của HEAD. */
  async forgotPasswordByToken(dto: ForgotPasswordDto): Promise<void> {
    const user = await this.users.findOne({ where: { email: dto.email } });
    if (!user || !user.active) return;

    const token = await this.tokenService.createVerificationToken(
      user.id,
      VerificationTokenType.PASSWORD_RESET,
    );
    this.eventEmitter.emit(
      AUTH_EVENTS.PASSWORD_RESET_REQUESTED,
      new PasswordResetRequestedEvent(user.id, user.email, user.fullName, token),
    );
  }

  /** Luồng đặt lại mật khẩu bằng token của HEAD. */
  async resetPasswordByToken(dto: ResetPasswordDto): Promise<void> {
    this.passwordService.assertStrong(dto.newPassword);
    const userId = await this.tokenService.consumeVerificationToken(
      dto.token,
      VerificationTokenType.PASSWORD_RESET,
    );
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user || !user.active) {
      throw badRequest('RESET_TOKEN_INVALID', 'Token đặt lại mật khẩu không hợp lệ');
    }
    await this.updatePasswordAndRevokeSessions(user, dto.newPassword);
  }

  /** Đổi mật khẩu khi đã đăng nhập, thu hồi phiên cũ và tạo phiên mới. */
  async changePassword(userId: string, dto: ChangePasswordDto): Promise<Session> {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw unauthorized('UNAUTHORIZED', 'Vui lòng đăng nhập lại');
    this.assertActive(user);
    if (!user.emailVerified) {
      throw forbidden('EMAIL_NOT_VERIFIED', 'Email chưa được xác thực');
    }

    if (!user.passwordHash) {
      throw badRequest('NO_PASSWORD_SET', AUTH_MESSAGES.NO_PASSWORD_SET);
    }
    if (!(await verifyPassword(dto.currentPassword, user.passwordHash))) {
      throw badRequest('WRONG_CURRENT_PASSWORD', AUTH_MESSAGES.WRONG_CURRENT_PASSWORD);
    }
    if (dto.currentPassword === dto.newPassword) {
      throw badRequest('SAME_PASSWORD', AUTH_MESSAGES.SAME_PASSWORD);
    }
    this.passwordService.assertStrong(dto.newPassword, {
      email: user.email,
      fullName: user.fullName,
    });

    await this.updatePasswordAndRevokeSessions(user, dto.newPassword);
    return this.issueSession(user);
  }

  async verifyOtp(input: VerifyOtpInput): Promise<Session> {
    const user = await this.users.findOne({ where: { email: input.email } });
    if (!user || user.emailVerified) throw badRequest('OTP_INVALID', 'Mã OTP không đúng hoặc đã hết hạn');
    this.assertActive(user);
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
    // Giữ dummy password check của HEAD cho tài khoản không có mật khẩu
    // và chỉ công bố trạng thái khóa tài khoản khi mật khẩu đúng.
    let passwordOk = false;
    if (user.passwordHash) {
      passwordOk = await verifyPassword(input.password, user.passwordHash);
    } else {
      await burnPasswordCheck(input.password);
    }

    const locked = isLocked(user, now);
    if (!passwordOk) {
      if (!locked) {
        const next = afterFailedLogin(user, now);
        await this.users.update(
          { id: user.id },
          { failedLogins: next.failedLogins, lockedUntil: next.lockedUntil },
        );
      }
      throw invalidCredentials();
    }

    if (locked) {
      throw tooMany('ACCOUNT_LOCKED', 'Tài khoản tạm thời bị khóa do đăng nhập sai nhiều lần, vui lòng thử lại sau', {
        retryAfter: lockRetryAfterSeconds(user, now),
      });
    }
    if (user.failedLogins !== 0 || user.lockedUntil) {
      await this.users.update({ id: user.id }, { failedLogins: 0, lockedUntil: null });
    }
    this.assertActive(user);
    if (!user.emailVerified) throw forbidden('EMAIL_NOT_VERIFIED', 'Email chưa được xác thực, vui lòng nhập mã OTP');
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
    // Giữ yêu cầu thu hồi tất cả phiên khi user bị vô hiệu hóa của HEAD.
    if (!user || !user.active || !user.emailVerified) {
      await this.revokeAllForUser(row.userId);
      throw invalidRefresh();
    }
    return this.issueSession(user, row.familyId);
  }

  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    await this.tokens.update({ tokenHash: sha256Hex(rawToken), revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  /** Đăng xuất mọi thiết bị (HEAD). */
  async logoutAll(userId: string): Promise<void> {
    await this.revokeAllForUser(userId);
  }

  private async updatePasswordAndRevokeSessions(user: User, newPassword: string): Promise<void> {
    const passwordHash = await hashPassword(newPassword);
    await this.users.update(
      { id: user.id },
      { passwordHash, failedLogins: 0, lockedUntil: null },
    );
    await this.revokeAllForUser(user.id);

    // Không làm thất bại thao tác đổi mật khẩu nếu thông báo email gửi lỗi.
    void Promise.resolve()
      .then(() => this.mail.sendPasswordChanged(user.email, user.fullName))
      .catch(() => this.logger.warn('Không gửi được email thông báo đổi mật khẩu'));
  }

  private async sendVerificationEmail(user: User): Promise<void> {
    const token = await this.tokenService.createVerificationToken(
      user.id,
      VerificationTokenType.EMAIL_VERIFY,
    );
    this.eventEmitter.emit(
      AUTH_EVENTS.EMAIL_VERIFICATION_REQUESTED,
      new EmailVerificationRequestedEvent(
        user.id,
        user.email,
        user.fullName,
        token,
      ),
    );
  }

  private assertActive(user: User): void {
    if (!user.active) {
      this.logger.warn(`Đăng nhập bị từ chối (tài khoản bị khóa): ${user.id}`);
      throw forbidden('ACCOUNT_DISABLED', 'Tài khoản đã bị khóa');
    }
  }

  revokeAllForUser(userId: string): Promise<unknown> {
    return this.tokens.update({ userId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  private revokeFamily(familyId: string): Promise<unknown> {
    return this.tokens.update({ familyId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  private async issueSession(user: User, familyId: string = randomUUID()): Promise<Session> {
    const refreshToken = randomToken(32);
    const refreshTokenExpiresAt = new Date(Date.now() + REFRESH_TTL_MS);
    await this.tokens.insert({
      userId: user.id,
      tokenHash: sha256Hex(refreshToken),
      familyId,
      expiresAt: refreshTokenExpiresAt,
    });
    // Dọn token hết hạn của người dùng này.
    await this.tokens.delete({ userId: user.id, expiresAt: LessThan(new Date()) });
    const accessToken = await signAccessToken(user);
    return { refreshToken, refreshTokenExpiresAt, body: { accessToken, expiresIn: ACCESS_TOKEN_TTL_SECONDS, user: toUserDto(user) } };
  }
}

const invalidCredentials = () => unauthorized('INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng');
const invalidRefresh = (code = 'INVALID_REFRESH_TOKEN') => unauthorized(code, 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');

function isUniqueViolation(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { driverError?: { code?: string } }).driverError?.code === '23505';
}