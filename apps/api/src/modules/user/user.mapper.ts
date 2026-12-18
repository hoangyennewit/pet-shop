import type { UserDto } from '@pet-shop/shared';
import type { User } from '../../database/entities.js';

export const toUserDto = (u: User): UserDto => ({
  id: u.id,
  email: u.email,
  fullName: u.fullName,
  phone: u.phone,
  role: u.role,
  emailVerified: u.emailVerified,
  createdAt: u.createdAt.toISOString(),
});
