import { Transform } from 'class-transformer';
import { IsOptional, IsString, Length, Matches } from 'class-validator';

import { EmailField, PasswordField } from './fields.js';

export class RegisterDto {
  @EmailField()
  email!: string;

  @PasswordField()
  password!: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(2, 150, { message: 'Họ tên từ 2 đến 150 ký tự' })
  fullName!: string;

  /** Số điện thoại Việt Nam: 0xxxxxxxxx hoặc +84xxxxxxxxx */
  @IsOptional()
  @Matches(/^(0|\+84)\d{9}$/, { message: 'Số điện thoại không hợp lệ' })
  phone?: string;
}
