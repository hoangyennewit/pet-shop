import { Body, Controller, Get, HttpCode, Inject, Patch, Post } from '@nestjs/common';
import {
  changePasswordSchema,
  updateProfileSchema,
  type ChangePasswordInput,
  type UpdateProfileInput,
  type UserDto,
} from '@pet-shop/shared';
import { CurrentUser, type AuthUser } from '../../common/auth.js';
import { zod } from '../../common/zod.pipe.js';
import { UserService } from './user.service.js';

@Controller('users/me')
export class UserController {
  constructor(@Inject(UserService) private readonly service: UserService) {}

  @Get()
  me(@CurrentUser() user: AuthUser): Promise<UserDto> {
    return this.service.me(user.id);
  }

  @Patch()
  update(@CurrentUser() user: AuthUser, @Body(zod(updateProfileSchema)) body: UpdateProfileInput): Promise<UserDto> {
    return this.service.updateProfile(user.id, body);
  }

  @Post('change-password')
  @HttpCode(204)
  async changePassword(@CurrentUser() user: AuthUser, @Body(zod(changePasswordSchema)) body: ChangePasswordInput): Promise<void> {
    await this.service.changePassword(user.id, body);
  }
}
