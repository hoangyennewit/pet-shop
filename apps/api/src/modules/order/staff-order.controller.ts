import { Body, Controller, Get, HttpCode, Inject, Param, Patch, Post, Query } from '@nestjs/common';
import { updateOrderLocationSchema, updateOrderStatusSchema, type UpdateOrderLocationInput, type UpdateOrderStatusInput } from '@pet-shop/shared';
import { z } from 'zod';
import { Roles } from '../../common/auth.js';
import { zod } from '../../common/zod.pipe.js';
import { OrderService, adminOrderListQuerySchema, type AdminOrderListQuery } from './order.service.js';

const uuid = z.string().uuid();

/** Nhân viên xử lý đơn (không gồm thống kê, khách hàng, sản phẩm của admin). */
@Roles('staff', 'admin')
@Controller('staff/orders')
export class StaffOrderController {
  constructor(@Inject(OrderService) private readonly orders: OrderService) {}

  @Get()
  list(@Query(zod(adminOrderListQuerySchema)) q: AdminOrderListQuery) {
    return this.orders.adminList(q);
  }

  @Get(':id')
  get(@Param('id', zod(uuid)) id: string) {
    return this.orders.adminGet(id);
  }

  @Patch(':id/status')
  updateStatus(@Param('id', zod(uuid)) id: string, @Body(zod(updateOrderStatusSchema)) body: UpdateOrderStatusInput) {
    return this.orders.adminUpdateStatus(id, body);
  }

  @Post(':id/location')
  @HttpCode(200)
  updateLocation(@Param('id', zod(uuid)) id: string, @Body(zod(updateOrderLocationSchema)) body: UpdateOrderLocationInput) {
    return this.orders.adminUpdateLocation(id, body);
  }
}
