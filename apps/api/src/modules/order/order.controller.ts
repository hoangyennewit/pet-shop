import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import {
  createOrderSchema,
  type CreateOrderInput,
} from '@pet-shop/shared';

import { z } from 'zod';

import {
  CurrentUser,
  type AuthUser,
} from '../../common/auth.js';

import { zod } from '../../common/zod.pipe.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

import { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';

import {
  OrderService,
  orderListQuerySchema,
  type OrderListQuery,
} from './order.service.js';

const uuid = z.string().uuid();

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrderController {
  constructor(
    @Inject(OrderService)
    private readonly service: OrderService,
  ) {}

  /** Tạo đơn hàng. */
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body(zod(createOrderSchema)) body: CreateOrderInput,
  ) {
    return this.service.create(user.id, body);
  }

  /** Lấy danh sách đơn hàng của người dùng. */
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query(zod(orderListQuerySchema)) q: OrderListQuery,
  ) {
    return this.service.list(user.id, q);
  }

  /** Lấy chi tiết đơn hàng của người dùng. */
  @Get(':id')
  get(
    @CurrentUser() user: AuthUser,
    @Param('id', zod(uuid)) id: string,
  ) {
    return this.service.getOwn(user.id, id);
  }

  /** Lấy trạng thái và lịch sử trạng thái của đơn hàng. */
  @Get(':id/status')
  getStatus(
    @Param('id', zod(uuid)) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.getStatus(id, {
      id: user.id,
      role: user.role,
    });
  }

  /** Khách hàng hủy đơn; nhân viên và quản trị cập nhật trạng thái. */
  @Patch(':id/status')
  updateStatus(
    @Param('id', zod(uuid)) id: string,
    @Body() dto: UpdateOrderStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.updateStatus(id, dto, {
      id: user.id,
      role: user.role,
    });
  }

  /** Khách hàng hủy đơn hàng của mình. */
  @Post(':id/cancel')
  @HttpCode(200)
  cancel(
    @CurrentUser() user: AuthUser,
    @Param('id', zod(uuid)) id: string,
  ) {
    return this.service.cancel(user.id, id);
  }
}