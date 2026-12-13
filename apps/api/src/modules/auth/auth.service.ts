import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { User } from '../user/entities/user.entity.js';
import { UsersService } from '../user/users.service.js';
import { AUTH_MESSAGES, VerificationTokenType } from './auth.constants.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import {
  AUTH_EVENTS,
  EmailVerificationRequestedEvent,
  PasswordResetRequestedEvent,
} from './events/auth.event.js';
import { AuthResult } from './interfaces/auth-result.interface.js';
import { RequestContext } from './interfaces/request-context.interface.js';
import { toAuthUser } from './mappers/auth-user.mapper.js';
import { PasswordService } from './providers/password.service.js';
import { TokenService } from './providers/token.service.js';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly passwordService: PasswordService,
    private readonly tokenService: TokenService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  // ───────────────────────── Đăng nhập ─────────────────────────
  async login(dto: LoginDto, ctx: RequestContext): Promise<AuthResult> {
    const user = await this.usersService.findByEmailWithPassword(dto.email);

    // Luôn tốn thời gian băm/so khớp dù email có tồn tại hay không,
    // để không lộ email nào đã đăng ký qua thời gian phản hồi.
    // Tài khoản tạo qua Google chưa có mật khẩu cũng đi nhánh "dummy".
    const passwordHash = user?.passwordHash ?? null;
    const passwordOk = passwordHash
      ? await this.passwordService.verify(passwordHash, dto.password)
      : await this.passwordService.verifyDummy(dto.password);

    // Sai email và sai mật khẩu dùng chung một thông báo.
    if (!user || !passwordOk) {
      throw new UnauthorizedException(AUTH_MESSAGES.INVALID_CREDENTIALS);
    }

    // Chỉ báo "bị khóa" sau khi mật khẩu đúng, tránh lộ trạng thái tài khoản.
    this.assertActive(user);

    return this.createSession(user, ctx);
  }

  // ───────────────────────── Phiên làm việc ─────────────────────────

  async refresh(
    rawRefreshToken: string | undefined,
    ctx: RequestContext,
  ): Promise<AuthResult> {
    if (!rawRefreshToken) {
      throw new UnauthorizedException(AUTH_MESSAGES.MISSING_REFRESH_TOKEN);
    }

    // Xoay vòng token: thu hồi token cũ, cấp token mới cùng "họ" (family).
    const rotated = await this.tokenService.rotateRefreshToken(
      rawRefreshToken,
      ctx,
    );

    const user = await this.usersService.findById(rotated.userId);
    if (!user || !user.isActive) {
      await this.tokenService.revokeAllForUser(rotated.userId);
      throw new UnauthorizedException();
    }

    return {
      accessToken: await this.tokenService.signAccessToken({
        sub: user.id,
        role: user.role,
      }),
      refreshToken: rotated.token,
      refreshTokenExpiresAt: rotated.expiresAt,
      user: toAuthUser(user),
    };
  }

  /** Đăng xuất thiết bị hiện tại. Idempotent: token lạ hoặc đã hết hạn vẫn OK. */
  async logout(rawRefreshToken: string | undefined): Promise<void> {
    if (!rawRefreshToken) return;
    await this.tokenService.revokeRefreshToken(rawRefreshToken);
  }

  /** Đăng xuất mọi thiết bị. */
  async logoutAll(userId: string): Promise<void> {
    await this.tokenService.revokeAllForUser(userId);
  }

  // ───────────────────────── Xác thực email ─────────────────────────

  async verifyEmail(token: string): Promise<void> {
    const userId = await this.tokenService.consumeVerificationToken(
      token,
      VerificationTokenType.EMAIL_VERIFY,
    );
    await this.usersService.markEmailVerified(userId);
  }

  /** Luôn trả về như nhau dù email có tồn tại hay không. */
  async resendVerification(email: string): Promise<void> {
    const user = await this.usersService.findByEmail(email);
    if (!user || !user.isActive || user.emailVerifiedAt) return;
    await this.sendVerificationEmail(user);
  }

  // ───────────────────────── Quên / đặt lại / đổi mật khẩu ─────────────────────────

  /** Luôn trả về như nhau dù email có tồn tại hay không. */
  async forgotPassword(dto: ForgotPasswordDto): Promise<void> {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user || !user.isActive) return;

    const token = await this.tokenService.createVerificationToken(
      user.id,
      VerificationTokenType.PASSWORD_RESET,
    );
    this.eventEmitter.emit(
      AUTH_EVENTS.PASSWORD_RESET_REQUESTED,
      new PasswordResetRequestedEvent(user.id, user.email, user.fullName, token),
    );
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    this.passwordService.assertStrong(dto.newPassword);

    const userId = await this.tokenService.consumeVerificationToken(
      dto.token,
      VerificationTokenType.PASSWORD_RESET,
    );

    const passwordHash = await this.passwordService.hash(dto.newPassword);
    await this.usersService.updatePassword(userId, passwordHash);

    // Mật khẩu đổi → mọi phiên cũ (kể cả của kẻ chiếm tài khoản) mất hiệu lực.
    await this.tokenService.revokeAllForUser(userId);
  }

  /** Đổi mật khẩu khi đang đăng nhập. Trả phiên mới để thiết bị hiện tại không bị đá ra. */
  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
    ctx: RequestContext,
  ): Promise<AuthResult> {
    const user = await this.usersService.findByIdWithPassword(userId);
    if (!user) throw new UnauthorizedException();

    // Tài khoản Google chưa có mật khẩu: dùng "Quên mật khẩu" để đặt lần đầu.
    if (!user.passwordHash) {
      throw new BadRequestException(AUTH_MESSAGES.NO_PASSWORD_SET);
    }

    const currentOk = await this.passwordService.verify(
      user.passwordHash,
      dto.currentPassword,
    );
    if (!currentOk) {
      throw new BadRequestException(AUTH_MESSAGES.WRONG_CURRENT_PASSWORD);
    }
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(AUTH_MESSAGES.SAME_PASSWORD);
    }
    this.passwordService.assertStrong(dto.newPassword, {
      email: user.email,
      fullName: user.fullName,
    });

    const passwordHash = await this.passwordService.hash(dto.newPassword);
    await this.usersService.updatePassword(user.id, passwordHash);
    await this.tokenService.revokeAllForUser(user.id);

    return this.createSession(user, ctx);
  }

  // ───────────────────────── Hàm nội bộ ─────────────────────────

  private async createSession(
    user: User,
    ctx: RequestContext,
  ): Promise<AuthResult> {
    const session = await this.tokenService.issueSession(user, ctx);
    return { ...session, user: toAuthUser(user) };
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
    if (!user.isActive) {
      this.logger.warn(`Đăng nhập bị từ chối (tài khoản bị khóa): ${user.id}`);
      throw new ForbiddenException(AUTH_MESSAGES.ACCOUNT_BLOCKED);
    }
  }
}