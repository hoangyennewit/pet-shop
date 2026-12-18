import { Body, Controller, Get, HttpCode, Inject, Param, Post, Query } from '@nestjs/common';
import { createOrderSchema, type CreateOrderInput } from '@pet-shop/shared';
import { z } from 'zod';
import { CurrentUser, type AuthUser } from '../../common/auth.js';
import { zod } from '../../common/zod.pipe.js';
import { OrderService, orderListQuerySchema, type OrderListQuery } from './order.service.js';

const uuid = z.string().uuid();

@Controller('orders')
export class OrderController {
  constructor(@Inject(OrderService) private readonly service: OrderService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body(zod(createOrderSchema)) body: CreateOrderInput) {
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

  @Post(':id/cancel')
  @HttpCode(200)
  cancel(@CurrentUser() user: AuthUser, @Param('id', zod(uuid)) id: string) {
    return this.service.cancel(user.id, id);
  }
}
