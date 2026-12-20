import {
  IsNotEmpty, IsOptional, IsString, Matches, MaxLength,
} from 'class-validator';

export class UpsertDefaultAddressDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  recipientName!: string;

  @Matches(/^(0|\+84)\d{9}$/, { message: 'Số điện thoại không hợp lệ' })
  phone!: string;

  /** Địa chỉ nhập trong một ô; lưu vào cột `street`. */
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  address!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  province?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  district?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  ward?: string;
}