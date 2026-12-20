import { PaymentStatus } from '../../payment/entities/payment.enums.js';
import { OrderStatus } from '../entities/order-status.enum.js';
import { OrderStatusHistoryView } from './order-status-history-view.interface.js';

export interface OrderStatusView {
  orderId: string;
  orderCode: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus | null;
  allowedNext: OrderStatus[];
  history: OrderStatusHistoryView[];
}