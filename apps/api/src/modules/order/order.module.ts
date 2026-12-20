import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Payment } from '../payment/entities/payment.entity.js';
import { OrderItem } from './entities/order-items.entity.js';
import { OrderStatusHistory } from './entities/order_status_histories.js';
import { Order } from './entities/order.entity.js';
import { OrderRepository } from './order.repository.js';
import { OrderService } from './order.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Order, OrderItem, OrderStatusHistory, Payment])],
  providers: [OrderService, OrderRepository],
  exports: [OrderService],
})
export class OrderModule {}