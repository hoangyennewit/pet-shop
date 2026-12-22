import {
  BadRequestException, ConflictException, Injectable, NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { OrderActor } from '../order/interfaces/order-actor.interface.js';
import { extractOrderCode } from '../order/order-code.js';
import { OrderService } from '../order/order.service.js';
import { PaymentMethod, PaymentStatus } from './entities/payment.enums.js';
import {
  ConfirmBankTransferInput, PaymentInfoView, PaymentProvider,
} from './interfaces/index.js';
import { PaymentRepository } from './payment.repository.js';
import { CodProvider } from './providers/cod.provider.js';
import { ConfirmPaymentInput } from './interfaces/confirm-payment-input.js';

@Injectable()
export class PaymentService {
  private readonly providers: Map<PaymentMethod, PaymentProvider>;

  constructor(
    private readonly dataSource: DataSource,
    private readonly repo: PaymentRepository,
    private readonly orders: OrderService,
    cod: CodProvider,
  ) {
    this.providers = new Map([cod].map((p) => [p.method, p]));
  }

  // ---------------------------------------------------------------------------
  // 1. Thông tin thanh toán của một đơn (kèm QR khi đang chờ chuyển khoản)
  // ---------------------------------------------------------------------------
  async getPaymentInfo(orderId: string, actor: OrderActor): Promise<PaymentInfoView> {
    const payment = await this.repo.findLatestByOrderId(this.dataSource.manager, orderId);
    // Khách xem đơn của người khác cũng nhận 404
    if (!payment || (!['admin', 'staff'].includes(actor.role) && payment.userId !== actor.id)) {
      throw new NotFoundException('Không tìm thấy thông tin thanh toán');
    }

    const provider = this.providers.get(payment.method);
    return {
      paymentId: payment.id,
      orderId: payment.orderId,
      orderCode: payment.orderCode,
      method: payment.method,
      amount: payment.amount,
      status: payment.status,
      paidAt: payment.paidAt,
      instruction:
        payment.status === PaymentStatus.PENDING && provider
          ? provider.buildInstruction(payment)
          : null,
    };
  }

  // ---------------------------------------------------------------------------
  // 3. Xác nhận đã nhận tiền (dùng chung cho chuyển khoản, ZaloPay, ...)
  // ---------------------------------------------------------------------------
  async confirmPaid(input: ConfirmPaymentInput): Promise<void> {
    const orderId = await this.dataSource.transaction(async (em) => {
      const payment = await this.repo.lockByOrderCode(em, input.orderCode, input.method);
      if (!payment) throw new NotFoundException('Không tìm thấy giao dịch cho mã đơn này');

      // Cổng thanh toán có thể gửi lặp: cùng giao dịch thì coi như đã xử lý xong
      if (payment.status === PaymentStatus.PAID && payment.transactionId === input.transactionId) {
        return payment.orderId;
      }
      const usedBy = await this.repo.findIdByTransactionId(em, input.method, input.transactionId);
      if (usedBy && usedBy !== payment.id) {
        throw new ConflictException('Mã giao dịch đã được dùng cho đơn khác');
      }
      if (payment.status !== PaymentStatus.PENDING) {
        throw new ConflictException(
          `Giao dịch đang ở trạng thái ${payment.status}, cần đối soát thủ công`,
        );
      }
      if (Math.round(payment.amount) !== input.amount) {
        throw new BadRequestException(
          `Số tiền không khớp (cần ${payment.amount}, nhận ${input.amount})`,
        );
      }

      await this.repo.markPaid(em, payment.id, input.transactionId, input.raw);
      return payment.orderId;
    });

    // Chạy sau khi giao dịch đã commit. Nếu bước này lỗi, lần gọi lại sẽ đi vào
    // nhánh "đã xử lý" ở trên rồi thử xác nhận đơn lần nữa.
    await this.orders.confirmAfterPayment(orderId);
  }

  // ---------------------------------------------------------------------------
  // 2. Xác nhận đã nhận tiền chuyển khoản (gọi từ webhook đã xác thực)
  // ---------------------------------------------------------------------------
  async confirmBankTransfer(input: ConfirmBankTransferInput): Promise<void> {
    const orderCode = extractOrderCode(input.transferContent);
    if (!orderCode) {
      throw new BadRequestException('Nội dung chuyển khoản không chứa mã đơn hàng');
    }

    const orderId = await this.dataSource.transaction(async (em) => {
      const payment = await this.repo.lockBankTransferByOrderCode(em, orderCode);
      if (!payment) throw new NotFoundException('Không tìm thấy giao dịch cho mã đơn này');

      // Webhook có thể gửi lặp: cùng giao dịch thì coi như đã xử lý xong
      if (payment.status === PaymentStatus.PAID && payment.transactionId === input.transactionId) {
        return payment.orderId;
      }
      const usedBy = await this.repo.findIdByTransactionId(
        em, PaymentMethod.BANK_TRANSFER, input.transactionId,
      );
      if (usedBy && usedBy !== payment.id) {
        throw new ConflictException('Mã giao dịch đã được dùng cho đơn khác');
      }
      if (payment.status !== PaymentStatus.PENDING) {
        throw new ConflictException(
          `Giao dịch đang ở trạng thái ${payment.status}, cần đối soát thủ công`,
        );
      }
      if (Math.round(payment.amount) !== input.amount) {
        throw new BadRequestException(
          `Số tiền không khớp (cần ${payment.amount}, nhận ${input.amount})`,
        );
      }

      await this.repo.markPaid(em, payment.id, input.transactionId, input.raw);
      return payment.orderId;
    });

    // Chạy sau khi giao dịch đã commit. Nếu bước này lỗi, webhook gửi lại
    // sẽ đi vào nhánh "đã xử lý" ở trên rồi thử xác nhận đơn lần nữa.
    await this.orders.confirmAfterPayment(orderId);
    }
}