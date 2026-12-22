import { Body, Controller, HttpCode, Inject, Post, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import {
  forgotPasswordSchema,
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
import { AuthService } from './auth.service.js';
import { AuthCookieService } from './auth-cookie.service.js';
import { REFRESH_COOKIE_NAME } from './auth.constants.js';

export const REFRESH_COOKIE = REFRESH_COOKIE_NAME;

/** Giới hạn chặt hơn mặc định cho toàn bộ /auth/*. */
const AUTH_THROTTLE = { default: { limit: () => getEnv().authThrottleLimit, ttl: 60_000 } };

@Public()
@Throttle(AUTH_THROTTLE)
@Controller('auth')
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService, @Inject(AuthCookieService) private readonly cookies: AuthCookieService) {}

  @Post('register')
  register(@Body(zod(registerSchema)) body: RegisterInput): Promise<RegisterResponse> {
    return this.auth.register(body);
  }

  @Post('verify-otp')
  @HttpCode(200)
  async verifyOtp(@Body(zod(verifyOtpSchema)) body: VerifyOtpInput, @Req() req: AuthedRequest, @Res({ passthrough: true }) res: Response): Promise<AuthResponse> {
    return this.cookies.respond(req, res, await this.auth.verifyOtp(body, this.cookies.getContext(req)));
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
  async login(@Body(zod(loginSchema)) body: LoginInput, @Req() req: AuthedRequest, @Res({ passthrough: true }) res: Response): Promise<AuthResponse> {
    return this.cookies.respond(req, res, await this.auth.login(body, this.cookies.getContext(req)));
  }

  @Post('refresh')
  @HttpCode(200)
  async refresh(@Req() req: AuthedRequest, @Res({ passthrough: true }) res: Response): Promise<AuthResponse> {
    return this.cookies.respond(req, res, await this.auth.refresh(this.cookies.getRefreshToken(req), this.cookies.getContext(req)));
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: AuthedRequest, @Res({ passthrough: true }) res: Response): Promise<void> {
    await this.auth.logout(this.cookies.getRefreshToken(req));
    this.cookies.clear(res);
  }

}