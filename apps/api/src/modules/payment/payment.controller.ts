import {
  Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Public } from '../auth/decorators/public.decorator.js';
import * as orderActorInterface from '../order/interfaces/order-actor.interface.js';
import { BankTransferWebhookDto } from './dto/bank-transfer-webhook.dto.js';
import { PaymentService } from './payment.service.js';
import { WebhookSecretGuard } from './webhook-secret-guard.js';

@Controller('payments')
export class PaymentController {
  constructor(private readonly payments: PaymentService) {}

  /** GET /v1/payments/orders/:orderId, thông tin thanh toán và mã QR của đơn. */
  @Get('orders/:orderId')
  getPaymentInfo(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @CurrentUser() user: orderActorInterface.OrderActor,
  ) {
    return this.payments.getPaymentInfo(orderId, { id: user.id, role: user.role });
  }

  

  /** POST /v1/payments/webhook/bank, ngân hàng hoặc bên trung gian báo đã nhận tiền. */
  @Public()
  @UseGuards(WebhookSecretGuard)
  @Post('webhook/bank')
  @HttpCode(HttpStatus.OK)
  async bankWebhook(@Body() dto: BankTransferWebhookDto) {
    await this.payments.confirmBankTransfer({ ...dto, raw: { ...dto } });
    return { success: true };
  }
}