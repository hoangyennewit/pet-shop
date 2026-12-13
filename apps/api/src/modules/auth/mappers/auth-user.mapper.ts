import { User } from '../../user/entities/user.entity.js';
import { AuthUser } from '../interfaces/auth-user.interface.js';

/** Chuyển entity User thành dữ liệu an toàn trả ra ngoài (không có passwordHash). */
export function toAuthUser(user: User): AuthUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    emailVerified: !!user.emailVerifiedAt,
  };
}
