import { SetMetadata, createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { Role } from '@pet-shop/shared';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
}

export type AuthedRequest = Request & { user?: AuthUser };

export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';

/** Route không cần đăng nhập. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
/** Route chỉ cho các vai trò liệt kê. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): AuthUser => {
  return ctx.switchToHttp().getRequest<AuthedRequest>().user as AuthUser;
});
