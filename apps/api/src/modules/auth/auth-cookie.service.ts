import { Injectable } from '@nestjs/common';
import type { CookieOptions, Request, Response } from 'express';
import type { AuthResponse } from '@pet-shop/shared';
import { getEnv } from '../../config/env.js';
import { ACCESS_COOKIE_NAME, ACCESS_COOKIE_PATH, REFRESH_COOKIE_NAME, REFRESH_COOKIE_PATH, SESSION_FLAG_COOKIE_NAME, MOBILE_CLIENT_HEADER } from './auth.constants.js';
import type { Session } from './auth.service.js';
import type { RequestContext } from './interfaces/request-context.interface.js';

@Injectable()
export class AuthCookieService {
  getContext(req: Request): RequestContext {
    return { ip: req.ip, userAgent: req.headers['user-agent'] };
  }
  getRefreshToken(req: Request): string | undefined {
    const mobile = req.headers[MOBILE_CLIENT_HEADER] === 'mobile';
    const value: unknown = mobile ? req.body?.refreshToken : req.cookies?.[REFRESH_COOKIE_NAME];
    return typeof value === 'string' && value.length > 0 && value.length <= 200 ? value : undefined;
  }
  respond(req: Request, res: Response, session: Session): AuthResponse & { refreshToken?: string } {
    const mobile = req.headers[MOBILE_CLIENT_HEADER] === 'mobile';
    res.setHeader('Cache-Control', 'no-store');
    if (mobile) return { ...session.body, refreshToken: session.refreshToken };
    res.cookie(REFRESH_COOKIE_NAME, session.refreshToken, { ...this.options(), path: REFRESH_COOKIE_PATH, expires: session.refreshTokenExpiresAt });
    res.cookie(ACCESS_COOKIE_NAME, session.body.accessToken, { ...this.options(), path: ACCESS_COOKIE_PATH, maxAge: session.body.expiresIn * 1000 });
    res.cookie(SESSION_FLAG_COOKIE_NAME, '1', { ...this.options(), httpOnly: false, path: '/', expires: session.refreshTokenExpiresAt });
    return session.body;
  }
  clear(res: Response): void {
    res.clearCookie(REFRESH_COOKIE_NAME, { ...this.options(), path: REFRESH_COOKIE_PATH });
    res.clearCookie(ACCESS_COOKIE_NAME, { ...this.options(), path: ACCESS_COOKIE_PATH });
    res.clearCookie(SESSION_FLAG_COOKIE_NAME, { ...this.options(), httpOnly: false, path: '/' });
  }
  private options(): CookieOptions {
    const domain = process.env.COOKIE_DOMAIN || undefined;
    return { httpOnly: true, sameSite: 'lax', secure: getEnv().isProduction, ...(domain ? { domain } : {}) };
  }
}