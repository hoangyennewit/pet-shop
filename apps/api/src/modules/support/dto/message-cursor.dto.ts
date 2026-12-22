import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';

export class MessageQueryDto {
  /** Chỉ lấy tin có id lớn hơn giá trị này (dùng khi hỏi tin mới). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  after?: number;
}

export class MarkReadDto {
  @IsInt()
  @Min(0)
  messageId: number;
}
