import { OrderStatus } from '../entities/order-status.enum.js';

export interface OrderStatusHistoryView {
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  note: string | null;
  changedBy: string | null;
  createdAt: Date;
}