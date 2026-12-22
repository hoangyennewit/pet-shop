import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { CartLine } from './interfaces/cart-line.interface.js';
import type { StockRow } from './interfaces/stock-row.js';
import type { InventoryLogEntry } from './interfaces/inventory-log-entry.interface.js';
import type { PromotionRow } from './interfaces/promotion-row.js';
import type { OrderItemRow } from './interfaces/order-item-row.interface.js';

@Injectable()
export class OrderRepository {
  // --- Giỏ hàng --------------------------------------------------------------

  async lockCart(em: EntityManager, userId: string): Promise<string | null> {
    const rows = await em.query<{ id: string }[]>(
      'SELECT id FROM carts WHERE user_id = $1 FOR UPDATE',
      [userId],
    );
    return rows[0]?.id ?? null;
  }

  /**
   * Lấy đúng các dòng được chọn; không JOIN sản phẩm để không bỏ sót
   * biến thể đã bị xóa. Service sẽ kiểm tra lại tồn kho và sản phẩm.
   */
  findSelectedCartItems(em: EntityManager, cartId: string) {
    return em.query<{ variantId: string; quantity: number }[]>(
      `SELECT variant_id AS "variantId", quantity
         FROM cart_items
        WHERE cart_id = $1 AND selected = TRUE
        ORDER BY variant_id
        FOR UPDATE`,
      [cartId],
    );
  }

  /** Giữ phương thức cũ, đổi JOIN/field sang entity ProductVariant mới. */
  findSelectedCartLines(em: EntityManager, cartId: string) {
    return em.query<CartLine[]>(
      `SELECT ci.variant_id AS "variantId", ci.quantity,
              v.price, v.sku, v.label AS "variantName", v.active AS "variantActive",
              p.name AS "productName",
              CASE WHEN p.active THEN 'ACTIVE' ELSE 'INACTIVE' END AS "productStatus",
              p.images ->> 0 AS "thumbnailUrl"
         FROM cart_items ci
         JOIN product_variants v ON v.id = ci.variant_id
         JOIN products p ON p.id = v."productId"
        WHERE ci.cart_id = $1 AND ci.selected = TRUE
        ORDER BY ci.variant_id
        FOR UPDATE OF ci`,
      [cartId],
    );
  }

  /** Chỉ xóa các biến thể thực tế đã checkout; tương thích caller cũ. */
  async clearSelectedCartItems(em: EntityManager, cartId: string, variantIds?: string[]) {
    if (variantIds !== undefined) {
      if (!variantIds.length) return;
      await em.query(
        'DELETE FROM cart_items WHERE cart_id = $1 AND selected = TRUE AND variant_id = ANY($2::uuid[])',
        [cartId, variantIds],
      );
      return;
    }
    await em.query('DELETE FROM cart_items WHERE cart_id = $1 AND selected = TRUE', [cartId]);
  }

  // --- Tồn kho vật lý -------------------------------------------------------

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
      'UPDATE inventories SET quantity_reserved = quantity_reserved + $2 WHERE variant_id = $1',
      [variantId, qty],
    );
  }

  async releaseStock(em: EntityManager, variantId: string, qty: number) {
    await em.query(
      'UPDATE inventories SET quantity_reserved = quantity_reserved - $2 WHERE variant_id = $1',
      [variantId, qty],
    );
  }

  async deductStock(em: EntityManager, variantId: string, qty: number) {
    await em.query(
      `UPDATE inventories
          SET quantity_on_hand = quantity_on_hand - $2,
              quantity_reserved = quantity_reserved - $2
        WHERE variant_id = $1`,
      [variantId, qty],
    );
  }

  async logInventory(em: EntityManager, log: InventoryLogEntry) {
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
    await em.query('UPDATE promotions SET used_count = used_count + 1 WHERE id = $1', [promotionId]);
  }

  async decreasePromotionUsage(em: EntityManager, promotionId: string) {
    await em.query(
      'UPDATE promotions SET used_count = GREATEST(used_count - 1, 0) WHERE id = $1',
      [promotionId],
    );
  }

  // --- Đơn hàng, thanh toán, sản phẩm ---------------------------------------

  findOrderItems(em: EntityManager, orderId: string) {
    return em.query<OrderItemRow[]>(
      `SELECT "variantId", quantity FROM order_items
        WHERE "orderId" = $1 AND "variantId" IS NOT NULL ORDER BY "variantId"`,
      [orderId],
    );
  }

  // Payment vẫn dùng các cột snake_case/enum HEAD; kiểm tra payment.entity.ts.
  async failPendingPayments(em: EntityManager, orderId: string) {
    await em.query(
      "UPDATE payments SET status = 'FAILED' WHERE order_id = $1 AND status = 'PENDING'",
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
      "UPDATE payments SET status = 'REFUNDED' WHERE order_id = $1 AND status = 'PAID'",
      [orderId],
    );
  }

  async increaseSoldCount(em: EntityManager, variantId: string, qty: number) {
    await em.query(
      `UPDATE products SET "soldCount" = "soldCount" + $2
        WHERE id = (SELECT "productId" FROM product_variants WHERE id = $1)`,
      [variantId, qty],
    );
  }
}