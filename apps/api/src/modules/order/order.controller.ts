import {
  Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';
import * as orderActorInterface from './interfaces/order-actor.interface.js';
import { OrderService } from './order.service.js';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrderController {
  constructor(private readonly orders: OrderService) {}

  /** POST /v1/orders, nút "Đặt hàng ngay": tạo đơn từ các sản phẩm đã chọn trong giỏ. */
  @Post()
  create(
    @CurrentUser() user: orderActorInterface.OrderActor,
    @Body() dto: CreateOrderDto,
  ) {
    return this.orders.createOrder(user.id, dto);
  }

  /** GET /v1/orders/:id/status, trạng thái và lịch sử đơn (giao diện có thể gọi lặp để chờ thanh toán). */
  @Get(':id/status')
  getStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: orderActorInterface.OrderActor,
  ) {
    return this.orders.getStatus(id, { id: user.id, role: user.role });
  }

  /** PATCH /v1/orders/:id/status, khách hủy đơn; nhân viên và quản trị chuyển trạng thái. */
  @Patch(':id/status')
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOrderStatusDto,
    @CurrentUser() user: orderActorInterface.OrderActor,
  ) {
    return this.orders.updateStatus(id, dto, { id: user.id, role: user.role });
  }
}