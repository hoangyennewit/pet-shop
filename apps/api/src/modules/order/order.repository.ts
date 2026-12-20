import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { CartLine } from './interfaces/cart-line.interface.js';
import { StockRow } from './interfaces/stock-row.js';
import { InventoryLogEntry } from './interfaces/inventory-log-entry.interface.js';
import { PromotionRow } from './interfaces/promotion-row.js';
import { OrderItemRow } from './interfaces/order-item-row.interface.js';

@Injectable()
export class OrderRepository {
  // --- Giỏ hàng -------------------------------------------------------------

  /** Khóa giỏ của user, trả về id giỏ (null nếu chưa có giỏ). */
  async lockCart(em: EntityManager, userId: string): Promise<string | null> {
    const rows = await em.query<{ id: string }[]>(
      `SELECT id FROM carts WHERE user_id = $1 FOR UPDATE`,
      [userId],
    );
    return rows[0]?.id ?? null;
  }

  findSelectedCartLines(em: EntityManager, cartId: string) {
    return em.query<CartLine[]>(
      `SELECT ci.variant_id AS "variantId", ci.quantity,
              v.price, v.sku, v.variant_name AS "variantName", v.is_active AS "variantActive",
              p.name AS "productName", p.status AS "productStatus",
              (SELECT i.url FROM product_images i
                WHERE i.product_id = p.id AND (i.variant_id = v.id OR i.variant_id IS NULL)
                ORDER BY (i.variant_id = v.id) DESC NULLS LAST, i.is_primary DESC, i.sort_order
                LIMIT 1) AS "thumbnailUrl"
         FROM cart_items ci
         JOIN product_variants v ON v.id = ci.variant_id
         JOIN products p ON p.id = v.product_id
        WHERE ci.cart_id = $1 AND ci.selected = TRUE
        ORDER BY ci.variant_id`,
      [cartId],
    );
  }

  async clearSelectedCartItems(em: EntityManager, cartId: string) {
    await em.query(`DELETE FROM cart_items WHERE cart_id = $1 AND selected = TRUE`, [cartId]);
  }

  // --- Tồn kho --------------------------------------------------------------

  /** Khóa các dòng tồn kho theo thứ tự variant_id (tránh deadlock). */
  async lockInventories(em: EntityManager, variantIds: string[]) {
    const rows = await em.query<StockRow[]>(
      `SELECT variant_id AS "variantId", quantity_on_hand AS "onHand", quantity_reserved AS reserved
         FROM inventories
        WHERE variant_id = ANY($1::uuid[])
        ORDER BY variant_id
        FOR UPDATE`,
      [variantIds],
    );
    return new Map(rows.map((r) => [r.variantId, r]));
  }

  async reserveStock(em: EntityManager, variantId: string, qty: number) {
    await em.query(
      `UPDATE inventories SET quantity_reserved = quantity_reserved + $2 WHERE variant_id = $1`,
      [variantId, qty],
    );
  }

  async releaseStock(em: EntityManager, variantId: string, qty: number) {
    await em.query(
      `UPDATE inventories SET quantity_reserved = quantity_reserved - $2 WHERE variant_id = $1`,
      [variantId, qty],
    );
  }

  /** Xuất kho: trừ tồn thực và bỏ phần đang giữ. */
  async deductStock(em: EntityManager, variantId: string, qty: number) {
    await em.query(
      `UPDATE inventories
          SET quantity_on_hand = quantity_on_hand - $2,
              quantity_reserved = quantity_reserved - $2
        WHERE variant_id = $1`,
      [variantId, qty],
    );
  }

  async logInventory(
    em: EntityManager,
    log: InventoryLogEntry,
  ) {
    await em.query(
      `INSERT INTO inventory_logs (variant_id, actor_id, type, quantity_change, reference_id, note)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [log.variantId, log.actorId, log.type, log.change, log.orderId, log.note],
    );
  }

  // --- Mã giảm giá ----------------------------------------------------------

  async findPromotionForUpdate(em: EntityManager, code: string) {
    const rows = await em.query<PromotionRow[]>(
      `SELECT id, discount_type AS "discountType", discount_value AS "discountValue",
              max_discount_amount AS "maxDiscountAmount", min_order_value AS "minOrderValue",
              usage_limit AS "usageLimit", used_count AS "usedCount",
              start_at AS "startAt", end_at AS "endAt", is_active AS "isActive"
         FROM promotions WHERE upper(code) = upper($1) FOR UPDATE`,
      [code],
    );
    return rows[0] ?? null;
  }

  async increasePromotionUsage(em: EntityManager, promotionId: string) {
    await em.query(`UPDATE promotions SET used_count = used_count + 1 WHERE id = $1`, [promotionId]);
  }

  async decreasePromotionUsage(em: EntityManager, promotionId: string) {
    await em.query(
      `UPDATE promotions SET used_count = GREATEST(used_count - 1, 0) WHERE id = $1`,
      [promotionId],
    );
  }

  // --- Đơn hàng, thanh toán, sản phẩm --------------------------------------

  findOrderItems(em: EntityManager, orderId: string) {
    return em.query<OrderItemRow[]>(
      `SELECT variant_id AS "variantId", quantity FROM order_items
        WHERE order_id = $1 ORDER BY variant_id`,
      [orderId],
    );
  }

  async failPendingPayments(em: EntityManager, orderId: string) {
    await em.query(
      `UPDATE payments SET status = 'FAILED' WHERE order_id = $1 AND status = 'PENDING'`,
      [orderId],
    );
  }

  async markCodPaid(em: EntityManager, orderId: string) {
    await em.query(
      `UPDATE payments SET status = 'PAID', paid_at = NOW()
        WHERE order_id = $1 AND method = 'COD' AND status = 'PENDING'`,
      [orderId],
    );
  }

  async markPaymentsRefunded(em: EntityManager, orderId: string) {
    await em.query(
      `UPDATE payments SET status = 'REFUNDED' WHERE order_id = $1 AND status = 'PAID'`,
      [orderId],
    );
  }

  async increaseSoldCount(em: EntityManager, variantId: string, qty: number) {
    await em.query(
      `UPDATE products SET sold_count = sold_count + $2
        WHERE id = (SELECT product_id FROM product_variants WHERE id = $1)`,
      [variantId, qty],
    );
  }
}