import {
  Body, Controller, Get, HttpCode, Inject, Param, Patch, Post, Query,
} from '@nestjs/common';
import { z } from 'zod';
import { phoneSchema } from '@pet-shop/shared';
import { CurrentUser, type AuthUser } from '../../common/auth.js';
import { zod } from '../../common/zod.pipe.js';
import { PaymentMethod, SUPPORTED_PAYMENT_METHODS } from '../payment/entities/payment.enums.js';
import {
  OrderService,
  mergedCreateOrderSchema,
  orderListQuerySchema,
  type OrderListQuery,
} from './order.service.js';

const uuid = z.string().uuid();
const legacyCartCheckoutSchema = z.object({
  shippingAddress: z.object({
    recipientName: z.string().trim().min(1).max(150),
    phone: phoneSchema,
    address: z.string().trim().min(1).max(500),
  }),
  paymentMethod: z.nativeEnum(PaymentMethod).refine((method) => SUPPORTED_PAYMENT_METHODS.includes(method)),
  promotionCode: z.string().trim().min(1).max(50).optional(),
  note: z.string().max(500).optional(),
});

// Bảo toàn POST /orders của cả hai nhánh; không nhận request có cả 2 kiểu checkout.
const checkoutSchema = z.preprocess((value) => {
  if (value && typeof value === 'object' && 'shippingAddress' in value &&
      ('items' in value || 'recipient' in value)) return undefined;
  return value;
}, z.union([mergedCreateOrderSchema, legacyCartCheckoutSchema]));

type CheckoutBody = z.infer<typeof checkoutSchema>;

const statusUpdateSchema = z.object({
  status: z.string().trim().min(1).max(20),
  note: z.string().max(500).optional(),
  location: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    label: z.string().trim().min(1).max(200),
  }).optional(),
});

@Controller('orders')
export class OrderController {
  constructor(@Inject(OrderService) private readonly service: OrderService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body(zod(checkoutSchema)) body: CheckoutBody) {
    if ('shippingAddress' in body) return this.service.createOrder(user.id, body);
    return this.service.create(user.id, body);
  }

  @Get()
  list(@CurrentUser() user: AuthUser, @Query(zod(orderListQuerySchema)) q: OrderListQuery) {
    return this.service.list(user.id, q);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', zod(uuid)) id: string) {
    return this.service.getOwn(user.id, id);
  }

  @Get(':id/status')
  getStatus(@Param('id', zod(uuid)) id: string, @CurrentUser() user: AuthUser) {
    return this.service.getStatus(id, { id: user.id, role: user.role });
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', zod(uuid)) id: string,
    @Body(zod(statusUpdateSchema)) dto: z.infer<typeof statusUpdateSchema>,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.updateStatus(id, dto, { id: user.id, role: user.role });
  }

  @Post(':id/cancel')
  @HttpCode(200)
  cancel(@CurrentUser() user: AuthUser, @Param('id', zod(uuid)) id: string) {
    return this.service.cancel(user.id, id);
  }
}