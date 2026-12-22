import { Transform } from 'class-transformer';
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

// Phải nhỏ hơn giới hạn body JSON mặc định (100kb); web nén ảnh trước khi gửi.
export const MAX_IMAGE_DATA_LENGTH = 90_000;

export class SendMessageDto {
  @IsOptional()
  @IsString()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @MaxLength(1000, { message: 'Tin nhắn tối đa 1000 ký tự' })
  body?: string;

  @IsOptional()
  @MaxLength(MAX_IMAGE_DATA_LENGTH, { message: 'Ảnh quá lớn' })
  @Matches(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/, {
    message: 'Ảnh không hợp lệ',
  })
  image?: string;
}
