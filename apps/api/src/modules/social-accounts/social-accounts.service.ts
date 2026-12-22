import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource, IsNull } from 'typeorm';
import { User, OtpCode, RefreshToken } from '../../database/entities.js';
import { UserSession } from '../auth/entities/user-session.entity.js';
import { VerificationToken } from '../auth/entities/verification-token.entity.js';
import { AuthService, type Session } from '../auth/auth.service.js';
import { AUTH_MESSAGES } from '../auth/auth.constants.js';
import { AUTH_EVENTS, UserRegisteredEvent } from '../auth/events/auth.event.js';
import type { RequestContext } from '../auth/interfaces/request-context.interface.js';
import type { GoogleLoginDto } from './dto/google-login.dto.js';
import { SocialAccount } from './entities/social-account.entity.js';
import { GoogleTokenVerifier } from './providers/google-token.verifier.js';
import type { GoogleProfile } from './interfaces/google-profile.interface.js';
import { SocialProvider } from './social-accounts.constants.js';

@Injectable()
export class SocialAccountsService {
  constructor(
    private readonly ds: DataSource,
    private readonly verifier: GoogleTokenVerifier,
    private readonly auth: AuthService,
    private readonly events: EventEmitter2,
  ) {}

  async loginWithGoogle(dto: GoogleLoginDto, ctx: RequestContext): Promise<Session> {
    const profile = await this.verifier.verify(dto.idToken);
    let result: { user: User; created: boolean };
    try { result = await this.resolveUser(profile); }
    catch (error) {
      // Retry only unique conflicts from a simultaneous first login.
      if ((error as { driverError?: { code?: string } })?.driverError?.code !== '23505') throw error;
      result = await this.resolveUser(profile);
    }
    if (result.created) this.events.emit(AUTH_EVENTS.USER_REGISTERED,
      new UserRegisteredEvent(result.user.id, result.user.email, result.user.fullName));
    return this.auth.issueSession(result.user, ctx);
  }

  private resolveUser(profile: GoogleProfile): Promise<{ user: User; created: boolean }> {
    return this.ds.transaction(async m => {
      const users = m.getRepository(User);
      const accounts = m.getRepository(SocialAccount);
      const provider = SocialProvider.GOOGLE;
      const linked = await accounts.findOneBy({ provider, providerUserId: profile.sub });
      if (linked) {
        const user = await users.findOne({ where: { id: linked.userId }, lock: { mode: 'pessimistic_write' } });
        if (!user?.active) throw new ForbiddenException(AUTH_MESSAGES.ACCOUNT_BLOCKED);
        return { user, created: false };
      }
      const email = profile.email.trim().toLowerCase();
      let user = await users.findOne({ where: { email }, lock: { mode: 'pessimistic_write' } });
      const created = !user;
      if (user) {
        if (!user.active) throw new ForbiddenException(AUTH_MESSAGES.ACCOUNT_BLOCKED);
        if (user.role !== 'customer' || !profile.emailAuthoritative)
          throw new ConflictException('Hãy đăng nhập bằng phương thức hiện tại để xác minh tài khoản trước khi liên kết Google.');
        // Do not attach a second Google identity to the same user silently.
        const previous = await accounts.findOneBy({ userId: user.id, provider });
        if (previous && previous.providerUserId !== profile.sub)
          throw new ConflictException('Tài khoản đã liên kết một tài khoản Google khác.');
        if (!user.emailVerified) {
          const now = new Date();
          await users.update({ id: user.id }, { passwordHash: null, emailVerified: true, emailVerifiedAt: now, failedLogins: 0, lockedUntil: null });
          await m.update(UserSession, { userId: user.id, revokedAt: IsNull() }, { revokedAt: now });
          await m.update(RefreshToken, { userId: user.id, revokedAt: IsNull() }, { revokedAt: now });
          await m.update(VerificationToken, { userId: user.id, usedAt: IsNull() }, { usedAt: now });
          await m.delete(OtpCode, { userId: user.id });
          user = await users.findOneByOrFail({ id: user.id });
        }
      } else {
        if (!profile.emailAuthoritative) throw new ConflictException('Email Google bên thứ ba cần xác thực qua đăng ký hoặc phương thức hiện có.');
        user = await users.save(users.create({
          email, fullName: profile.fullName.slice(0, 150), avatarUrl: profile.avatarUrl ?? null,
          passwordHash: null, emailVerified: true, emailVerifiedAt: new Date(),
          role: 'customer', active: true,
        }));
      }
      await accounts.insert({ userId: user.id, provider, providerUserId: profile.sub, email });
      return { user, created };
    });
  }
}
