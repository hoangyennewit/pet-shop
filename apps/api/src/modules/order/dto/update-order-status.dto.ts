import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { OrderStatus } from '../entities/order-status.enum.js';

export class UpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  status!: OrderStatus;

  /** Bắt buộc khi nhân viên/quản trị hủy đơn (lý do hủy). */
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}