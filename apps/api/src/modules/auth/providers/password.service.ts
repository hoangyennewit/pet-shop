import { BadRequestException, Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';

export const PASSWORD_POLICY = {
  MIN_LENGTH: 8,
  MAX_LENGTH: 128,
} as const;

/** Một số mật khẩu quá phổ biến (so khớp sau khi chuyển chữ thường). */
const COMMON_PASSWORDS = new Set([
  '12345678', '123456789', '1234567890', '11111111', '00000000', '987654321',
  '123123123', '12345678a', 'a12345678', '1q2w3e4r', 'abc12345', 'abcd1234',
  'password', 'password1', 'password12', 'password123', 'passw0rd',
  'qwerty123', 'qwerty12', 'qwertyuiop', 'iloveyou1', 'admin123', 'admin1234',
  'letmein123', 'welcome123', 'matkhau123', 'matkhau1234',
]);

/** Thông tin của chính người dùng, để cấm mật khẩu đoán được từ đó. */
export interface PasswordContext {
  email?: string;
  fullName?: string;
}

/**
 * Mọi logic bảo mật mật khẩu nằm ở đây, để đăng ký / đăng nhập / đổi / đặt lại
 * mật khẩu đều dùng chung một chính sách:
 *   - Độ mạnh: validateStrength / assertStrong
 *   - Băm và so khớp: hash / verify / verifyDummy (argon2id, có muối ngẫu nhiên)
 */
@Injectable()
export class PasswordService {
  private dummyHash: Promise<string> | null = null;

  // ───────────────────────── Độ mạnh mật khẩu ─────────────────────────

  /** Trả về danh sách lý do mật khẩu chưa đạt (mảng rỗng = đạt). */
  validateStrength(password: string, context: PasswordContext = {}): string[] {
    const problems: string[] = [];

    if (password.length < PASSWORD_POLICY.MIN_LENGTH) {
      problems.push(`Mật khẩu tối thiểu ${PASSWORD_POLICY.MIN_LENGTH} ký tự`);
    }
    if (password.length > PASSWORD_POLICY.MAX_LENGTH) {
      problems.push(`Mật khẩu tối đa ${PASSWORD_POLICY.MAX_LENGTH} ký tự`);
    }
    if (!/\p{L}/u.test(password)) {
      problems.push('Mật khẩu phải có ít nhất một chữ cái');
    }
    if (!/\d/.test(password)) {
      problems.push('Mật khẩu phải có ít nhất một chữ số');
    }
    if (/^(.)\1+$/u.test(password)) {
      problems.push('Mật khẩu không được chỉ lặp lại một ký tự');
    }

    const lowered = password.toLowerCase();
    if (COMMON_PASSWORDS.has(lowered)) {
      problems.push('Mật khẩu quá phổ biến, hãy chọn mật khẩu khác');
    }

    const emailName = context.email?.split('@')[0]?.toLowerCase();
    if (emailName && emailName.length >= 4 && lowered.includes(emailName)) {
      problems.push('Mật khẩu không được chứa phần tên trong email của bạn');
    }

    return problems;
  }

  /** Ném 400 (kèm danh sách lý do) nếu mật khẩu chưa đạt. */
  assertStrong(password: string, context: PasswordContext = {}): void {
    const problems = this.validateStrength(password, context);
    if (problems.length > 0) throw new BadRequestException(problems);
  }

  // ───────────────────────── Băm và so khớp ─────────────────────────

  /** argon2id với muối ngẫu nhiên riêng cho mỗi lần băm. */
  hash(plain: string): Promise<string> {
    return argon2.hash(plain, { type: argon2.argon2id });
  }

  async verify(hash: string, plain: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, plain);
    } catch {
      return false; // hash hỏng/không đúng định dạng thì coi như không khớp
    }
  }

  /**
   * Tốn đúng thời gian một lần so khớp thật rồi luôn trả false. Dùng khi email
   * không tồn tại, để kẻ tấn công không phân biệt "sai email" và "sai mật khẩu"
   * qua độ trễ phản hồi.
   */
  async verifyDummy(plain: string): Promise<boolean> {
    this.dummyHash ??= this.hash('dummy-password-for-timing-only');
    await this.verify(await this.dummyHash, plain);
    return false;
  }
}
