import { Transform, Type } from 'class-transformer';
import {
  IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, ValidateNested,
} from 'class-validator';
import { PaymentMethod, SUPPORTED_PAYMENT_METHODS } from '../../payment/entities/payment.enums.js';

class ShippingAddressDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  recipientName!: string; // Tên người nhận

  @Matches(/^(0|\+84)\d{9}$/, { message: 'Số điện thoại không hợp lệ' })
  phone!: string; // Số điện thoại người nhận

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  address!: string; // Địa chỉ nhận hàng
}

export class CreateOrderDto {
  @ValidateNested()
  @Type(() => ShippingAddressDto)
  shippingAddress!: ShippingAddressDto;

  @IsIn(SUPPORTED_PAYMENT_METHODS, { message: 'Phương thức thanh toán chưa được hỗ trợ' })
  paymentMethod!: PaymentMethod;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(50)
  promotionCode?: string; // Mã khuyến mãi (nếu có)

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}