import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, QueryFailedError, Repository } from 'typeorm';

import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { User } from './entities/user.entity.js';
import { CreateSocialUserInput } from './interfaces/create-social-user.interface.js';
import { CreateUserInput } from './interfaces/create-user.interface.js';

/** Mã lỗi PostgreSQL khi vi phạm ràng buộc unique. */
const PG_UNIQUE_VIOLATION = '23505';

const MESSAGES = {
  EMAIL_TAKEN: 'Email đã được sử dụng',
  PHONE_TAKEN: 'Số điện thoại đã được sử dụng',
  USER_NOT_FOUND: 'Không tìm thấy người dùng',
} as const;

/**
 * Chịu trách nhiệm dữ liệu và hồ sơ người dùng.
 * KHÔNG biết gì về đăng nhập, token hay mật khẩu thô: module `auth` gọi
 * sang đây, không có chiều ngược lại.
 */
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  // ───────────────────────── Truy vấn ─────────────────────────

  findById(id: string): Promise<User | null> {
    return this.users.findOne({ where: { id } });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.users.findOne({ where: { email: this.normalizeEmail(email) } });
  }

  /** Giống findById nhưng có kèm passwordHash (chỉ dùng cho xác thực). */
  findByIdWithPassword(id: string): Promise<User | null> {
    return this.users
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.id = :id', { id })
      .getOne();
  }

  /** Giống findByEmail nhưng có kèm passwordHash (chỉ dùng cho xác thực). */
  findByEmailWithPassword(email: string): Promise<User | null> {
    return this.users
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.email = :email', { email: this.normalizeEmail(email) })
      .getOne();
  }

  // ───────────────────────── Tạo user ─────────────────────────

  async create(input: CreateUserInput): Promise<User> {
    const user = this.users.create({
      email: this.normalizeEmail(input.email),
      passwordHash: input.passwordHash,
      fullName: input.fullName,
      phone: input.phone ?? null,
    });
    return this.saveUnique(user);
  }

  /** Tạo user từ Google: email đã được Google xác thực, chưa có mật khẩu. */
  async createFromSocial(input: CreateSocialUserInput): Promise<User> {
    const user = this.users.create({
      email: this.normalizeEmail(input.email),
      passwordHash: null,
      fullName: input.fullName,
      avatarUrl: input.avatarUrl ?? null,
      emailVerified: true,
      emailVerifiedAt: new Date(),
    });
    return this.saveUnique(user);
  }

  // ───────────────────────── Cập nhật ─────────────────────────

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<User> {
    const user = await this.findById(userId);
    if (!user) throw new NotFoundException(MESSAGES.USER_NOT_FOUND);

    // Chỉ ghi đè trường client thật sự gửi lên.
    if (dto.fullName !== undefined) user.fullName = dto.fullName.trim();
    if (dto.phone !== undefined) user.phone = dto.phone;
    if (dto.avatarUrl !== undefined) user.avatarUrl = dto.avatarUrl;

    return this.saveUnique(user);
  }

  /**
   * Đánh dấu đã xác thực email. Idempotent: gọi lại khi đã xác thực
   * thì không làm gì và không ghi đè thời điểm xác thực đầu tiên.
   */
  async markEmailVerified(userId: string): Promise<void> {
    await this.users.update(
      { id: userId, emailVerifiedAt: IsNull() },
      { emailVerified: true, emailVerifiedAt: new Date() },
    );
  }

  /** Nhận mật khẩu ĐÃ BĂM. Việc băm do PasswordService (module auth) làm. */
  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    const result = await this.users.update({ id: userId }, { passwordHash });
    this.assertFound(result.affected);
  }

  /** Xóa mật khẩu (dùng khi gộp tài khoản Google để chặn pre-hijacking). */
  async clearPassword(userId: string): Promise<void> {
    const result = await this.users.update({ id: userId }, { passwordHash: null });
    this.assertFound(result.affected);
  }

  // ───────────────────────── Hàm nội bộ ─────────────────────────

  /**
   * Lưu user và đổi lỗi vi phạm unique của DB thành 409.
   * Cần thiết vì hai request đồng thời có thể cùng vượt qua bước kiểm tra
   * "chưa tồn tại" ở tầng trên. Cột `phone` cũng là UNIQUE nên phải phân
   * biệt trùng email với trùng số điện thoại để báo đúng lỗi.
   */
  private async saveUnique(user: User): Promise<User> {
    try {
      return await this.users.save(user);
    } catch (error) {
      const driverError =
        error instanceof QueryFailedError
          ? (error.driverError as
              | { code?: string; constraint?: string }
              | undefined)
          : undefined;

      if (driverError?.code === PG_UNIQUE_VIOLATION) {
        throw new ConflictException(
          driverError.constraint?.includes('phone')
            ? MESSAGES.PHONE_TAKEN
            : MESSAGES.EMAIL_TAKEN,
        );
      }
      throw error;
    }
  }

  private assertFound(affected?: number | null): void {
    if (!affected) throw new NotFoundException(MESSAGES.USER_NOT_FOUND);
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }
}