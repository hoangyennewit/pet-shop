import { Inject, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IS_PUBLIC_KEY, type AuthedRequest } from './auth.js';
import { forbidden, unauthorized } from './errors.js';
import { verifyAccessToken } from './utils/jwt.js';
import { User } from '../database/entities.js';
import { ACCESS_COOKIE_NAME } from '../modules/auth/auth.constants.js';

/** Guard toàn cục: mọi route cần Bearer access token hợp lệ, trừ route gắn @Public(). */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [ctx.getHandler(), ctx.getClass()]);
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const header = req.headers.authorization ?? '';
    const bearer = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    const cookieToken = (req.cookies as Record<string, string> | undefined)?.[ACCESS_COOKIE_NAME] ?? '';
    const token = bearer || cookieToken;

    const userId = token ? await verifyAccessToken(token) : null;
    if (!userId) {
      if (isPublic) return true;
      throw unauthorized('UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục');
    }
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) {
      if (isPublic) return true;
      throw unauthorized('UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục');
    }
    if (!user.active) {
      if (isPublic) return true;
      throw forbidden('ACCOUNT_DISABLED', 'Tài khoản đã bị khóa');
    }
    req.user = { id: user.id, email: user.email, fullName: user.fullName, role: user.role };
    return true;
  }
}
