import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

/** Dạng ZaloPay gửi tới: { data: "<chuỗi JSON>", mac: "<chữ ký>", type: 1 }. */
export class ZaloPayCallbackDto {
  @IsString()
  @IsNotEmpty()
  data!: string;

  @IsString()
  @IsNotEmpty()
  mac!: string;

  @IsOptional()
  @IsInt()
  type?: number;
}