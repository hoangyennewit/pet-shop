import { IsOptional, IsString, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class SuggestQueryDto {
  @IsString()
  @MaxLength(200)
  query!: string;

  @IsOptional()
  @Type(() => Number)
  limit = 8;
}