import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import type { SyncCartDto } from './dto/sync-cart.dto.js';

@Injectable()
export class CartRepository {
  async getOrCreateUserCart(em: EntityManager, userId: string): Promise<string> {
    const rows = await em.query<{ id: string }[]>(
      `INSERT INTO carts (user_id)
       VALUES ($1)
       ON CONFLICT (user_id) DO UPDATE SET updated_at = NOW()
       RETURNING id`,
      [userId],
    );
    return rows[0].id;
  }

  findSellableVariantIds(em: EntityManager, variantIds: string[]): Promise<{ id: string }[]> {
    if (variantIds.length === 0) return Promise.resolve([]);
    return em.query<{ id: string }[]>(
      `SELECT v.id
         FROM product_variants v
         JOIN products p ON p.id = v.product_id
        WHERE v.id = ANY($1::uuid[])
          AND v.is_active = TRUE
          AND p.status = 'ACTIVE'`,
      [variantIds],
    );
  }

  async replaceItems(
    em: EntityManager,
    cartId: string,
    items: SyncCartDto['items'],
  ): Promise<void> {
    await em.query(`DELETE FROM cart_items WHERE cart_id = $1`, [cartId]);
    if (items.length === 0) return;

    await em.query(
      `INSERT INTO cart_items (cart_id, variant_id, quantity, selected)
       SELECT $1, incoming.variant_id, incoming.quantity, incoming.selected
         FROM UNNEST($2::uuid[], $3::int[], $4::boolean[])
           AS incoming(variant_id, quantity, selected)`,
      [
        cartId,
        items.map((item) => item.variantId),
        items.map((item) => item.quantity),
        items.map((item) => item.selected),
      ],
    );
  }
}
