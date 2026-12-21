import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { Payment } from '../payment/entities/payment.entity.js';
import { OrderItem } from './entities/order-items.entity.js';
import { OrderStatusHistory } from './entities/order_status_histories.js';
import { Order } from './entities/order.entity.js';
import { OrderController } from './order.controller.js';
import { OrderRepository } from './order.repository.js';
import { OrderService } from './order.service.js';

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([Order, OrderItem, OrderStatusHistory, Payment]),
  ],
  controllers: [OrderController],
  providers: [OrderService, OrderRepository],
  exports: [OrderService],
})
export class OrderModule {}