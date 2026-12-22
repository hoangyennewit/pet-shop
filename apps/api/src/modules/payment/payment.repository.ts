import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { PaymentMethod } from './entities/payment.enums.js';
import { PaymentRow } from './interfaces/payment-row.interface.js';

const SELECT_PAYMENT = `
  SELECT p.id, p.order_id AS "orderId", o.code AS "orderCode", o.status AS "orderStatus", o."userId" AS "userId",
         p.method, p.amount::float8 AS amount, p.status,
         p.transaction_id AS "transactionId", p.paid_at AS "paidAt"
    FROM payments p
    JOIN orders o ON o.id = p.order_id`;

/** Toàn bộ truy vấn SQL thô của module thanh toán. */
@Injectable()
export class PaymentRepository {
  async findLatestByOrderId(em: EntityManager, orderId: string) {
    const rows = await em.query<PaymentRow[]>(
      `${SELECT_PAYMENT} WHERE p.order_id = $1 ORDER BY p.created_at DESC LIMIT 1`,
      [orderId],
    );
    return rows[0] ?? null;
  }

  /** Khóa giao dịch gần nhất của đơn có mã `orderCode` theo phương thức thanh toán. */
  async lockByOrderCode(em: EntityManager, orderCode: string, method: PaymentMethod) {
    const rows = await em.query<PaymentRow[]>(
      `${SELECT_PAYMENT}
        WHERE o.code = $1 AND p.method = $2
        ORDER BY p.created_at DESC LIMIT 1
        FOR UPDATE OF p`,
      [orderCode, method],
    );
    return rows[0] ?? null;
  }

  /** Khóa giao dịch chuyển khoản gần nhất của đơn có mã `orderCode`. */
  async lockBankTransferByOrderCode(em: EntityManager, orderCode: string) {
    const rows = await em.query<PaymentRow[]>(
      `${SELECT_PAYMENT}
        WHERE o.code = $1 AND p.method = $2
        ORDER BY p.created_at DESC LIMIT 1
        FOR UPDATE OF p`,
      [orderCode, PaymentMethod.BANK_TRANSFER],
    );
    return rows[0] ?? null;
  }

  async findIdByTransactionId(em: EntityManager, method: PaymentMethod, transactionId: string) {
    const rows = await em.query<{ id: string }[]>(
      `SELECT id FROM payments WHERE method = $1 AND transaction_id = $2 LIMIT 1`,
      [method, transactionId],
    );
    return rows[0]?.id ?? null;
  }

  /** Lưu mã giao dịch của lần tạo thanh toán mới nhất (chưa trả tiền). */
  async setTransactionId(em: EntityManager, paymentId: string, transactionId: string) {
    await em.query(`UPDATE payments SET transaction_id = $2 WHERE id = $1`, [
      paymentId,
      transactionId,
    ]);
  }

  async markPaid(
    em: EntityManager,
    paymentId: string,
    transactionId: string,
    raw: Record<string, unknown>,
  ) {
    await em.query(
      `UPDATE payments
          SET status = 'PAID', paid_at = NOW(), transaction_id = $2, raw_response = $3::jsonb
        WHERE id = $1`,
      [paymentId, transactionId, JSON.stringify(raw)],
    );
  }
}