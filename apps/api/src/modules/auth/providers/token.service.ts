import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { DataSource, IsNull, Repository } from 'typeorm';

import {
  AUTH_MESSAGES,
  REFRESH_REUSE_GRACE_MS,
  VERIFICATION_TTL_MS,
  VerificationTokenType,
} from '../auth.constants.js';
import { UserSession } from '../entities/user-session.entity.js';
import { VerificationToken } from '../entities/verification-token.entity.js';
import { IssuedSession } from '../interfaces/issued-session.interface.js';
import { JwtPayload } from '../interfaces/jwt-payload.interface.js';
import { RequestContext } from '../interfaces/request-context.interface.js';

export interface IssuedRefreshToken {
  token: string;
  expiresAt: Date;
}

export interface RotatedRefreshToken extends IssuedRefreshToken {
  userId: string;
}

interface SessionOwner {
  id: string;
  role: string;
}

/**
 * Nơi DUY NHẤT sinh và quản lý token của BACKEND, dùng chung cho cả đăng nhập
 * truyền thống lẫn Google. (Token của Google chỉ để chứng minh danh tính một
 * lần; sau đó mọi request đều dùng token do service này cấp.)
 *
 *  - Access token : JWT sống ngắn (mặc định 15 phút), không lưu DB.
 *  - Refresh token: chuỗi ngẫu nhiên sống lâu, chỉ lưu BẢN BĂM, xoay vòng mỗi lần dùng.
 *  - Verification token: xác thực email / đặt lại mật khẩu, dùng một lần.
 */
@Injectable()
export class TokenService {
  private readonly refreshTtlMs: number;

  constructor(
    private readonly jwtService: JwtService,
    config: ConfigService,
    private readonly dataSource: DataSource,
    @InjectRepository(UserSession)
    private readonly sessions: Repository<UserSession>,
    @InjectRepository(VerificationToken)
    private readonly verificationTokens: Repository<VerificationToken>,
  ) {
    const days = Number(config.get('REFRESH_TOKEN_TTL_DAYS') ?? 14);
    this.refreshTtlMs = days * 24 * 60 * 60 * 1000;
  }

  // ───────────────────────── Cấp phiên (access + refresh) ─────────────────────────

  /** Cấp cặp token cho một lần đăng nhập mới (mật khẩu hoặc Google). */
  async issueSession(
    owner: SessionOwner,
    ctx: RequestContext,
  ): Promise<IssuedSession> {
    const [accessToken, refresh] = await Promise.all([
      this.signAccessToken({ sub: owner.id, role: owner.role }),
      this.issueRefreshToken(owner.id, ctx),
    ]);

    return {
      accessToken,
      refreshToken: refresh.token,
      refreshTokenExpiresAt: refresh.expiresAt,
    };
  }

  /** Ký access token. Thời hạn lấy từ JWT_ACCESS_EXPIRES_IN (mặc định 15m). */
  signAccessToken(payload: JwtPayload): Promise<string> {
    return this.jwtService.signAsync(payload);
  }

  // ───────────────────────── Refresh token ─────────────────────────

  /** Tạo refresh token cho lần đăng nhập mới (mở một "họ" token mới). */
  async issueRefreshToken(
    userId: string,
    ctx: RequestContext,
  ): Promise<IssuedRefreshToken> {
    const created = await this.insertSession(
      this.sessions,
      userId,
      ctx,
      randomUUID(),
    );
    return { token: created.token, expiresAt: created.expiresAt };
  }

  /**
   * Đổi refresh token cũ lấy token mới (xoay vòng). Token cũ bị thu hồi ngay.
   * Nếu một token ĐÃ được xoay vòng lại bị dùng lần nữa (dấu hiệu bị đánh cắp),
   * thu hồi cả "họ" token để buộc đăng nhập lại.
   */
  async rotateRefreshToken(
    rawToken: string,
    ctx: RequestContext,
  ): Promise<RotatedRefreshToken> {
    const session = await this.sessions.findOne({
      where: { refreshTokenHash: this.hash(rawToken) },
    });
    if (!session) throw this.invalidRefresh();

    const now = new Date();

    if (session.revokedAt) {
      const justRotated =
        now.getTime() - session.revokedAt.getTime() < REFRESH_REUSE_GRACE_MS;
      if (session.replacedById && !justRotated) {
        await this.revokeFamily(session.familyId); // phát hiện dùng lại
      }
      throw this.invalidRefresh();
    }
    if (session.expiresAt <= now) throw this.invalidRefresh();

    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(UserSession);

      // "Giành" token: chỉ một request song song thắng được dòng này
      const claimed = await repo.update(
        { id: session.id, revokedAt: IsNull() },
        { revokedAt: now },
      );
      if (!claimed.affected) throw this.invalidRefresh();

      const next = await this.insertSession(
        repo,
        session.userId,
        ctx,
        session.familyId,
      );
      await repo.update({ id: session.id }, { replacedById: next.id });

      return {
        userId: session.userId,
        token: next.token,
        expiresAt: next.expiresAt,
      };
    });
  }

  /** Đăng xuất thiết bị hiện tại. Idempotent. */
  async revokeRefreshToken(rawToken: string): Promise<void> {
    await this.sessions.update(
      { refreshTokenHash: this.hash(rawToken), revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  /** Đăng xuất mọi thiết bị. */
  async revokeAllForUser(userId: string): Promise<void> {
    await this.sessions.update(
      { userId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  private async revokeFamily(familyId: string): Promise<void> {
    await this.sessions.update(
      { familyId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  // ───────────────────────── Token xác thực email / đặt lại mật khẩu ─────────────────────────

  /** Tạo token dùng một lần. Token cũ chưa dùng cùng loại bị vô hiệu. Trả về BẢN GỐC để gửi mail. */
  async createVerificationToken(
    userId: string,
    type: VerificationTokenType,
  ): Promise<string> {
    await this.verificationTokens.update(
      { userId, type, usedAt: IsNull() },
      { usedAt: new Date() },
    );

    const token = this.generateToken();
    await this.verificationTokens.save(
      this.verificationTokens.create({
        userId,
        type,
        tokenHash: this.hash(token),
        expiresAt: new Date(Date.now() + VERIFICATION_TTL_MS[type]),
        usedAt: null,
      }),
    );
    return token;
  }

  /**
   * Dùng token (đúng loại, chưa dùng, chưa hết hạn) và trả về userId.
   * Chỉ MỘT câu UPDATE nên hai request đồng thời không thể cùng dùng một token.
   */
  async consumeVerificationToken(
    rawToken: string,
    type: VerificationTokenType,
  ): Promise<string> {
    const result = await this.verificationTokens
      .createQueryBuilder()
      .update()
      .set({ usedAt: () => 'NOW()' })
      .where(
        'token_hash = :hash AND type = :type AND used_at IS NULL AND expires_at > NOW()',
        { hash: this.hash(rawToken), type },
      )
      .returning('user_id')
      .execute();

    const row = (result.raw as { user_id: string }[])[0];
    if (!row) {
      throw new BadRequestException(AUTH_MESSAGES.INVALID_VERIFICATION_TOKEN);
    }
    return row.user_id;
  }

  // ───────────────────────── Hàm nội bộ ─────────────────────────

  private async insertSession(
    repo: Repository<UserSession>,
    userId: string,
    ctx: RequestContext,
    familyId: string,
  ): Promise<{ id: string; token: string; expiresAt: Date }> {
    const token = this.generateToken();
    const expiresAt = new Date(Date.now() + this.refreshTtlMs);

    const saved = await repo.save(
      repo.create({
        userId,
        refreshTokenHash: this.hash(token),
        familyId,
        revokedAt: null,
        replacedById: null,
        userAgent: ctx.userAgent ?? null,
        ipAddress: ctx.ip?.slice(0, 45) ?? null,
        expiresAt,
      }),
    );
    return { id: saved.id, token, expiresAt };
  }

  /** 48 byte ngẫu nhiên → chuỗi URL-safe, không đoán được. */
  private generateToken(): string {
    return randomBytes(48).toString('base64url');
  }

  /**
   * SHA-256 là đủ cho token ngẫu nhiên entropy cao (khác mật khẩu do người
   * dùng đặt, vốn cần argon2), và cho phép tra cứu theo bản băm bằng index.
   */
  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private invalidRefresh(): UnauthorizedException {
    return new UnauthorizedException(AUTH_MESSAGES.INVALID_REFRESH_TOKEN);
  }
}