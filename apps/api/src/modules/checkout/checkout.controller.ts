import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import * as orderActorInterface from '../order/interfaces/order-actor.interface.js';
import { CheckoutService } from './checkout.service.js';

@Controller('checkout')
export class CheckoutController {
  constructor(private readonly checkout: CheckoutService) {}

  /** GET /v1/checkout, dữ liệu để dựng trang thanh toán. */
  @Get()
  getCheckoutData(@CurrentUser() user: orderActorInterface.OrderActor) {
    return this.checkout.getCheckoutData(user.id);
  }
}