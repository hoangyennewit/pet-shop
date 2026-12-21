import {
  Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post,
} from '@nestjs/common';
import { CurrentUser } from '../../auth/decorators/current-user.decorator.js';
import { Public } from '../../auth/decorators/public.decorator.js';
import * as orderActorInterface from '../../order/interfaces/order-actor.interface.js';
import { ZaloPayCallbackDto } from './dto/zalopay-callback.dto.js';
import { ZaloPayService } from './zalopay.service.js';

@Controller('payments/zalopay')
export class ZaloPayController {
  constructor(private readonly zaloPay: ZaloPayService) {}

  /** POST /v1/payments/zalopay/orders/:orderId, tạo link thanh toán ZaloPay cho đơn. */
  @Post('orders/:orderId')
  createPayment(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @CurrentUser() user: orderActorInterface.OrderActor,
  ) {
    return this.zaloPay.createPayment(orderId, { id: user.id, role: user.role });
  }

  /** POST /v1/payments/zalopay/orders/:orderId/sync, hỏi ZaloPay trạng thái thật của đơn. */
  @Post('orders/:orderId/sync')
  @HttpCode(HttpStatus.OK)
  syncPayment(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @CurrentUser() user: orderActorInterface.OrderActor,
  ) {
    return this.zaloPay.syncPayment(orderId, { id: user.id, role: user.role });
  }

  /** POST /v1/payments/zalopay/callback, ZaloPay gọi khi người dùng đã trả tiền. */
  @Public()
  @Post('callback')
  @HttpCode(HttpStatus.OK) // luôn 200, kết quả nằm ở return_code
  callback(@Body() dto: ZaloPayCallbackDto) {
    return this.zaloPay.handleCallback(dto);
  }
}