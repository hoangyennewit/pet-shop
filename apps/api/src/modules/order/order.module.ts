import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  Order,
  OrderItem,
  OrderEvent,
  Product,
  ProductVariant,
  User,
} from '../../database/entities.js';

import { AuthModule } from '../auth/auth.module.js';
import { NotificationModule } from '../notification/notification.module.js';
import { Payment } from '../payment/entities/payment.entity.js';
import { OrderController } from './order.controller.js';
import { OrderRepository } from './order.repository.js';
import { OrderService } from './order.service.js';

@Module({
  imports: [
    AuthModule,
    NotificationModule,
    ConfigModule,
    TypeOrmModule.forFeature([
      Order,
      OrderItem,
      OrderEvent,
      Product,
      ProductVariant,
      User,
      Payment,
    ]),
  ],
  controllers: [OrderController],
  providers: [OrderService, OrderRepository],
  exports: [OrderService],
})
export class OrderModule {}