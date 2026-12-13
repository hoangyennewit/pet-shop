import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

/** Email: bỏ khoảng trắng, chuyển chữ thường, kiểm tra định dạng. */
export function EmailField() {
  return applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' ? value.trim().toLowerCase() : value,
    ),
    IsEmail({}, { message: 'Email không hợp lệ' }),
    MaxLength(255),
  );
}

/**
 * Mật khẩu: DTO chỉ kiểm tra kiểu và độ dài tối đa (chặn payload khổng lồ).
 * Chính sách độ mạnh nằm ở PasswordService để có MỘT nơi duy nhất quyết định.
 */
export function PasswordField() {
  return applyDecorators(
    IsString(),
    IsNotEmpty({ message: 'Vui lòng nhập mật khẩu' }),
    MaxLength(128, { message: 'Mật khẩu tối đa 128 ký tự' }),
  );
}

/** Token dạng chuỗi (xác thực email, đặt lại mật khẩu...). */
export function TokenField() {
  return applyDecorators(IsString(), IsNotEmpty(), MaxLength(512));
}
