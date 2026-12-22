import { Body, Controller, HttpCode, Inject, Post, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Response } from 'express';
import {
  forgotPasswordSchema,
  googleLoginSchema,
  type GoogleLoginInput,
  loginSchema,
  registerSchema,
  resendOtpSchema,
  resetPasswordSchema,
  verifyOtpSchema,
  type AuthResponse,
  type ForgotPasswordInput,
  type LoginInput,
  type RegisterInput,
  type RegisterResponse,
  type ResendOtpInput,
  type ResetPasswordInput,
  type VerifyOtpInput,
} from '@pet-shop/shared';
import { Public, type AuthedRequest } from '../../common/auth.js';
import { zod } from '../../common/zod.pipe.js';
import { getEnv } from '../../config/env.js';
import { AuthService, REFRESH_TTL_MS, type Session } from './auth.service.js';

export const REFRESH_COOKIE = 'pj_rt';
const COOKIE_PATH = '/api/v1/auth';

const cookieOptions = (): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: getEnv().isProduction,
  path: COOKIE_PATH,
});

/** Giới hạn chặt hơn mặc định cho toàn bộ /auth/*. */
const AUTH_THROTTLE = { default: { limit: () => getEnv().authThrottleLimit, ttl: 60_000 } };

@Public()
@Throttle(AUTH_THROTTLE)
@Controller('auth')
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  @Post('register')
  register(@Body(zod(registerSchema)) body: RegisterInput): Promise<RegisterResponse> {
    return this.auth.register(body);
  }

  @Post('verify-otp')
  @HttpCode(200)
  async verifyOtp(@Body(zod(verifyOtpSchema)) body: VerifyOtpInput, @Res({ passthrough: true }) res: Response): Promise<AuthResponse> {
    return this.respond(res, await this.auth.verifyOtp(body));
  }

  @Post('resend-otp')
  @HttpCode(200)
  resendOtp(@Body(zod(resendOtpSchema)) body: ResendOtpInput): Promise<RegisterResponse> {
    return this.auth.resendOtp(body);
  }

  @Post('forgot-password')
  @HttpCode(200)
  forgotPassword(@Body(zod(forgotPasswordSchema)) body: ForgotPasswordInput): Promise<RegisterResponse> {
    return this.auth.forgotPassword(body);
  }

  @Post('reset-password')
  @HttpCode(204)
  async resetPassword(@Body(zod(resetPasswordSchema)) body: ResetPasswordInput): Promise<void> {
    await this.auth.resetPassword(body);
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body(zod(loginSchema)) body: LoginInput, @Res({ passthrough: true }) res: Response): Promise<AuthResponse> {
    return this.respond(res, await this.auth.login(body));
  }

  @Post('google')
  @HttpCode(200)
  async google(@Body(zod(googleLoginSchema)) body: GoogleLoginInput, @Res({ passthrough: true }) res: Response): Promise<AuthResponse> {
    return this.respond(res, await this.auth.googleLogin(body.idToken));
  }

  @Post('refresh')
  @HttpCode(200)
  async refresh(@Req() req: AuthedRequest, @Res({ passthrough: true }) res: Response): Promise<AuthResponse> {
    try {
      return this.respond(res, await this.auth.refresh(readCookie(req)));
    } catch (err) {
      res.clearCookie(REFRESH_COOKIE, cookieOptions());
      throw err;
    }
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: AuthedRequest, @Res({ passthrough: true }) res: Response): Promise<void> {
    await this.auth.logout(readCookie(req));
    res.clearCookie(REFRESH_COOKIE, cookieOptions());
  }

  private respond(res: Response, session: Session): AuthResponse {
    res.cookie(REFRESH_COOKIE, session.refreshToken, { ...cookieOptions(), maxAge: REFRESH_TTL_MS });
    res.setHeader('Cache-Control', 'no-store');
    return session.body;
  }
}

function readCookie(req: AuthedRequest): string | undefined {
  const value = (req as unknown as { cookies?: Record<string, unknown> }).cookies?.[REFRESH_COOKIE];
  return typeof value === 'string' && value.length > 0 && value.length <= 200 ? value : undefined;
}
