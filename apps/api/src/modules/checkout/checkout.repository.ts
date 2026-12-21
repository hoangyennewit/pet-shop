import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { UserAddressRow } from '../user/interfaces/user-address-row.interface.js';
import { CheckoutItemRow, CheckoutProfile, CheckoutVoucherRow } from './interfaces/index.js';

/** Truy vấn SQL thô cho trang thanh toán (chỉ đọc). */
@Injectable()
export class CheckoutRepository {
  findSelectedItems(em: EntityManager, userId: string) {
    return em.query<CheckoutItemRow[]>(
      `SELECT ci.id, ci.variant_id AS "variantId",
              p.name AS "productName", v.variant_name AS "variantName",
              v.price::float8 AS "unitPrice", ci.quantity,
              COALESCE(inv.quantity_on_hand - inv.quantity_reserved, 0) AS available,
              (v.is_active AND p.status = 'ACTIVE') AS purchasable,
              (SELECT i.url FROM product_images i
                WHERE i.product_id = p.id AND (i.variant_id = v.id OR i.variant_id IS NULL)
                ORDER BY (i.variant_id = v.id) DESC NULLS LAST, i.is_primary DESC, i.sort_order
                LIMIT 1) AS "thumbnailUrl"
         FROM cart_items ci
         JOIN carts c ON c.id = ci.cart_id
         JOIN product_variants v ON v.id = ci.variant_id
         JOIN products p ON p.id = v.product_id
         LEFT JOIN inventories inv ON inv.variant_id = v.id
        WHERE c.user_id = $1 AND ci.selected = TRUE
        ORDER BY ci.created_at`,
      [userId],
    );
  }

  async findDefaultAddress(em: EntityManager, userId: string) {
    const rows = await em.query<UserAddressRow[]>(
      `SELECT id, recipient_name AS "recipientName", phone, province, district, ward, street
         FROM user_addresses
        WHERE user_id = $1 AND is_default = TRUE
        ORDER BY updated_at DESC LIMIT 1`,
      [userId],
    );
    return rows[0] ?? null;
  }

  async findProfile(em: EntityManager, userId: string) {
    const rows = await em.query<CheckoutProfile[]>(
      `SELECT full_name AS "fullName", phone, email FROM users WHERE id = $1`,
      [userId],
    );
    return rows[0] ?? { fullName: '', phone: null, email: '' };
  }

  /** Các mã đang hiệu lực và còn lượt dùng. */
  findActiveVouchers(em: EntityManager) {
    return em.query<CheckoutVoucherRow[]>(
      `SELECT code, name, discount_type AS "discountType", discount_value AS "discountValue",
              max_discount_amount AS "maxDiscountAmount", min_order_value AS "minOrderValue",
              end_at AS "endAt"
         FROM promotions
        WHERE is_active = TRUE AND NOW() BETWEEN start_at AND end_at
          AND (usage_limit IS NULL OR used_count < usage_limit)
        ORDER BY end_at`,
    );
  }
}