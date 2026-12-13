import { IsOptional, IsString, MaxLength } from 'class-validator';

/** Web gửi refresh token qua cookie nên body có thể trống. Mobile gửi trong body. */
export class RefreshTokenDto {
  @IsOptional()
  @IsString()
  @MaxLength(512)
  refreshToken?: string;
}
