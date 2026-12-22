import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import type { ChangePasswordInput, UpdateProfileInput, UserDto } from '@pet-shop/shared';
import { badRequest, notFound, unauthorized } from '../../common/errors.js';
import { hashPassword, verifyPassword } from '../../common/utils/password.js';
import { UserSession } from '../auth/entities/user-session.entity.js';
import { RefreshToken, User } from '../../database/entities.js';
import { toUserDto } from './user.mapper.js';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(RefreshToken) private readonly tokens: Repository<RefreshToken>,
    @InjectRepository(UserSession) private readonly sessions: Repository<UserSession>,
  ) {}

  async me(id: string): Promise<UserDto> {
    return toUserDto(await this.require(id));
  }

  async updateProfile(id: string, input: UpdateProfileInput): Promise<UserDto> {
    const user = await this.require(id);
    if (input.fullName !== undefined) user.fullName = input.fullName;
    if (input.phone !== undefined) user.phone = input.phone;
    return toUserDto(await this.users.save(user));
  }

  /** Đổi mật khẩu rồi thu hồi mọi refresh token (đăng xuất mọi thiết bị). */
  async changePassword(id: string, input: ChangePasswordInput): Promise<void> {
    const user = await this.require(id);
    if (!user.passwordHash || !(await verifyPassword(input.currentPassword, user.passwordHash))) {
      throw unauthorized('INVALID_CREDENTIALS', 'Mật khẩu hiện tại không đúng');
    }
    if (input.currentPassword === input.newPassword) {
      throw badRequest('PASSWORD_UNCHANGED', 'Mật khẩu mới phải khác mật khẩu hiện tại');
    }
    await this.users.update({ id }, { passwordHash: await hashPassword(input.newPassword), failedLogins: 0, lockedUntil: null });
    await this.tokens.update({ userId: id, revokedAt: IsNull() }, { revokedAt: new Date() });
    await this.sessions.update({ userId: id, revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  private async require(id: string): Promise<User> {
    const user = await this.users.findOne({ where: { id } });
    if (!user) throw notFound('USER_NOT_FOUND', 'Không tìm thấy người dùng');
    return user;
  }
}