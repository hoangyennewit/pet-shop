import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AUTH_MESSAGES } from '../auth/auth.constants.js';
import { AUTH_EVENTS, UserRegisteredEvent } from '../auth/events/auth.event.js';
import { AuthResult } from '../auth/interfaces/auth-result.interface.js';
import { RequestContext } from '../auth/interfaces/request-context.interface.js';
import { toAuthUser } from '../auth/mappers/auth-user.mapper.js';
import { TokenService } from '../auth/providers/token.service.js';
import { User } from '../user/entities/user.entity.js';
import { UsersService } from '../user/users.service.js';
import { GoogleLoginDto } from './dto/google-login.dto.js';
import { SocialAccount } from './entities/social-account.entity.js';
import { GoogleTokenVerifier } from './providers/google-token.verifier.js';
import { GoogleProfile } from './interfaces/google-profile.interface.js';
import { SocialProvider } from './social-accounts.constants.js';

/**
 * Đăng nhập bằng tài khoản bên thứ ba (hiện là Google):
 *   1. Xác minh ID token của Google (GoogleTokenVerifier)
 *   2. Tìm/liên kết/tạo user và LƯU liên kết vào bảng social_accounts
 *   3. Nhờ TokenService cấp token riêng của backend (access 15 phút + refresh)
 */
@Injectable()
export class SocialAccountsService {
  constructor(
    @InjectRepository(SocialAccount)
    private readonly accounts: Repository<SocialAccount>,
    private readonly googleTokenVerifier: GoogleTokenVerifier,
    private readonly usersService: UsersService,
    private readonly tokenService: TokenService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async loginWithGoogle(
    dto: GoogleLoginDto,
    ctx: RequestContext,
  ): Promise<AuthResult> {
    const profile = await this.googleTokenVerifier.verify(dto.idToken);
    const user = await this.resolveUser(SocialProvider.GOOGLE, profile);

    this.assertActive(user);

    const session = await this.tokenService.issueSession(user, ctx);
    return { ...session, user: toAuthUser(user) };
  }

  /**
   * Tìm hoặc tạo user ứng với tài khoản Google, theo thứ tự:
   *  1. Google này đã liên kết trước đó      → dùng user đã liên kết
   *  2. Email trùng một user có sẵn          → liên kết vào user đó
   *  3. Chưa có gì                           → tạo user mới
   */
  private async resolveUser(
    provider: SocialProvider,
    profile: GoogleProfile,
  ): Promise<User> {
    // 1. Đã liên kết
    const linked = await this.accounts.findOne({
      where: { provider, providerUserId: profile.sub },
    });
    if (linked) {
      const linkedUser = await this.usersService.findById(linked.userId);
      if (linkedUser) return linkedUser;
    }

    // 2. Email trùng tài khoản có sẵn
    const email = profile.email.trim().toLowerCase();
    const existing = await this.usersService.findByEmail(email);
    if (existing) return this.linkToExistingUser(existing, provider, profile);

    // 3. Tạo user mới (email do Google xác thực, chưa có mật khẩu)
    try {
      const created = await this.usersService.createFromSocial({
        email,
        fullName: profile.fullName,
        avatarUrl: profile.avatarUrl,
      });
      await this.saveLink(created.id, provider, profile.sub, email);
      this.eventEmitter.emit(
        AUTH_EVENTS.USER_REGISTERED,
        new UserRegisteredEvent(created.id, created.email, created.fullName),
      );
      return created;
    } catch (error) {
      // Hai lần đăng nhập Google đầu tiên chạy song song: bên kia đã tạo user
      if (error instanceof ConflictException) {
        const raced = await this.usersService.findByEmail(email);
        if (raced) return this.linkToExistingUser(raced, provider, profile);
      }
      throw error;
    }
  }

  private async linkToExistingUser(
    existing: User,
    provider: SocialProvider,
    profile: GoogleProfile,
  ): Promise<User> {
    this.assertActive(existing);

    if (!existing.emailVerifiedAt) {
      // Chống "pre-hijacking": kẻ xấu có thể đã đăng ký trước bằng email của
      // nạn nhân (chưa xác thực) và biết mật khẩu. Khi chủ thật đăng nhập
      // Google: xóa mật khẩu cũ, thu hồi mọi phiên, rồi mới liên kết.
      await this.usersService.clearPassword(existing.id);
      await this.tokenService.revokeAllForUser(existing.id);
      await this.usersService.markEmailVerified(existing.id);
    }

    await this.saveLink(existing.id, provider, profile.sub, existing.email);

    // Đọc lại để trả đúng trạng thái emailVerified vừa cập nhật
    return (await this.usersService.findById(existing.id)) ?? existing;
  }

  /** Lưu liên kết vào social_accounts. Đã tồn tại thì bỏ qua (idempotent). */
  private async saveLink(
    userId: string,
    provider: SocialProvider,
    providerUserId: string,
    email: string,
  ): Promise<void> {
    await this.accounts
      .createQueryBuilder()
      .insert()
      .values({ userId, provider, providerUserId, email })
      .orIgnore() // ON CONFLICT DO NOTHING theo UNIQUE (provider, provider_user_id)
      .execute();
  }

  private assertActive(user: User): void {
    if (!user.isActive) {
      throw new ForbiddenException(AUTH_MESSAGES.ACCOUNT_BLOCKED);
    }
  }
}