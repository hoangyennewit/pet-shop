import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CookieOptions, Request, Response } from 'express';

import {
  MOBILE_CLIENT_HEADER,
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_PATH,
  SESSION_FLAG_COOKIE_NAME,
} from './auth.constants.js';
import { AuthResponseBody } from './interfaces/auth-response.interface.js';
import { AuthResult } from './interfaces/auth-result.interface.js';
import { RequestContext } from './interfaces/request-context.interface.js';

/**
 * Tách việc "đặt cookie / quyết định trả gì cho web hay mobile" khỏi controller,
 * để AuthController và SocialAccountsController dùng chung một cách làm.
 *
 *  - Web   : refresh token trong cookie httpOnly (JS không đọc được) + cookie cờ
 *            `has_session` để proxy.ts của Next.js biết "có vẻ đã đăng nhập".
 *  - Mobile: (header X-Client-Type: mobile) refresh token trả trong body.
 */
@Injectable()
export class AuthCookieService {
  private readonly secure: boolean;
  private readonly domain?: string;

  constructor(config: ConfigService) {
    this.secure = config.get('NODE_ENV') === 'production';
    this.domain = config.get<string>('COOKIE_DOMAIN') || undefined;
  }

  getContext(req: Request): RequestContext {
    return { ip: req.ip, userAgent: req.headers['user-agent'] };
  }

  /** Mobile gửi refresh token trong body, web gửi trong cookie. */
  getRefreshToken(req: Request, bodyToken?: string): string | undefined {
    const fromCookie = (req.cookies as Record<string, string> | undefined)?.[
      REFRESH_COOKIE_NAME
    ];
    return fromCookie ?? bodyToken;
  }

  /** Đặt cookie (nếu là web) và trả về body JSON cho client. */
  respond(req: Request, res: Response, result: AuthResult): AuthResponseBody {
    const mobile = req.headers[MOBILE_CLIENT_HEADER] === 'mobile';

    if (!mobile) {
      res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, {
        ...this.baseOptions(),
        httpOnly: true,
        path: REFRESH_COOKIE_PATH,
        expires: result.refreshTokenExpiresAt,
      });
      res.cookie(SESSION_FLAG_COOKIE_NAME, '1', {
        ...this.baseOptions(),
        httpOnly: false, // cố ý: không chứa bí mật, để phía web đọc được
        path: '/',
        expires: result.refreshTokenExpiresAt,
      });
    }

    return {
      accessToken: result.accessToken,
      user: result.user,
      ...(mobile ? { refreshToken: result.refreshToken } : {}),
    };
  }

  clear(res: Response): void {
    res.clearCookie(REFRESH_COOKIE_NAME, {
      ...this.baseOptions(),
      httpOnly: true,
      path: REFRESH_COOKIE_PATH,
    });
    res.clearCookie(SESSION_FLAG_COOKIE_NAME, {
      ...this.baseOptions(),
      path: '/',
    });
  }

  private baseOptions(): CookieOptions {
    return {
      secure: this.secure,
      sameSite: 'lax',
      ...(this.domain ? { domain: this.domain } : {}),
    };
  }
}
