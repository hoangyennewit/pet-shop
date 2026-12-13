import { Body, Controller, HttpCode, HttpStatus, Post, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AuthCookieService } from '../auth/auth-cookie.service.js';
import { Public } from '../auth/decorators/public.decorator.js';
import type { AuthResponseBody } from '../auth/interfaces/auth-response.interface.js';
import { GoogleLoginDto } from './dto/google-login.dto.js';
import { SocialAccountsService } from './social-accounts.service.js';

@Controller('auth')
export class SocialAccountsController {
  constructor(
    private readonly socialAccountsService: SocialAccountsService,
    private readonly cookies: AuthCookieService,
  ) {}

  /** POST /v1/auth/google  { idToken } */
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('google')
  @HttpCode(HttpStatus.OK)
  async google(
    @Body() dto: GoogleLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseBody> {
    const result = await this.socialAccountsService.loginWithGoogle(
      dto,
      this.cookies.getContext(req),
    );
    return this.cookies.respond(req, res, result);
  }
}
