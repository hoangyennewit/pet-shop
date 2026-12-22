import { Body, Controller, Get, Headers, HttpCode, Inject, Param, Post } from '@nestjs/common';
import { bankWebhookSchema, zalopayCallbackSchema, type BankWebhookInput, type ZalopayCallbackInput } from '@pet-shop/shared';
import { z } from 'zod';
import { CurrentUser, Public, type AuthUser } from '../../common/auth.js';
import { zod } from '../../common/zod.pipe.js';
import { PaymentService } from './payment.service.js';

const uuid = z.string().uuid();

@Controller()
export class PaymentController {
  constructor(@Inject(PaymentService) private readonly service: PaymentService) {}

  @Get('orders/:id/payment')
  info(@CurrentUser() user: AuthUser, @Param('id', zod(uuid)) id: string) {
    return this.service.info(user.id, id);
  }

  @Post('orders/:id/payment/zalopay')
  @HttpCode(200)
  create(@CurrentUser() user: AuthUser, @Param('id', zod(uuid)) id: string) {
    return this.service.createZalopay(user.id, id);
  }

  @Post('orders/:id/payment/zalopay/sync')
  @HttpCode(200)
  sync(@CurrentUser() user: AuthUser, @Param('id', zod(uuid)) id: string) {
    return this.service.syncZalopay(user.id, id);
  }

  @Public()
  @Post('payments/webhook/bank')
  @HttpCode(204)
  bank(@Headers('x-webhook-secret') secret: string | undefined, @Body(zod(bankWebhookSchema)) body: BankWebhookInput) {
    return this.service.confirmBankTransfer(secret ?? '', body);
  }

  @Public()
  @Post('payments/zalopay/callback')
  @HttpCode(200)
  callback(@Body(zod(zalopayCallbackSchema)) body: ZalopayCallbackInput) {
    return this.service.zalopayCallback(body);
  }
}
