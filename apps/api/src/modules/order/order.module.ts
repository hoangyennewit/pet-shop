import { Module } from '@nestjs/common';
import { NotificationModule } from '../notification/notification.module.js';
import { OrderController } from './order.controller.js';
import { StaffOrderController } from './staff-order.controller.js';
import { OrderService } from './order.service.js';

@Module({
  imports: [NotificationModule],
  controllers: [OrderController, StaffOrderController],
  providers: [OrderService],
  exports: [OrderService],
})
export class OrderModule {}
