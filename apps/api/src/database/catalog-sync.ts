import type { EntityManager } from 'typeorm';
import { badRequest, conflict } from '../common/errors.js';

/** Sync a catalog product's normalized brand and pet-type dimensions. */
export async function syncCatalogDimensions(m: EntityManager, productId: string): Promise<void> {
  const [p] = await m.query<{ brand: string; species: string }[]>(
    'SELECT brand, species FROM products WHERE id=$1', [productId]);
  if (!p) return;
  if (p.brand.trim()) {
    // Stable unique slug for normalized brand name; no hard-coded fake brand.
    const [brand] = await m.query<{ id: string }[]>(`
      INSERT INTO brands(name, slug)
      VALUES ($1::text, 'brand-' || md5(lower(trim($1::text))))
      ON CONFLICT (slug) DO UPDATE
      SET name = EXCLUDED.name RETURNING id`,
      [p.brand.trim()]
    );
  } else await m.query('UPDATE products SET brand_id=NULL WHERE id=$1', [productId]);
  // Preserve manually supplied additional links; seed the canonical species dimension.
  const pet = p.species === 'dog' ? ['Chó', 'cho'] : p.species === 'cat' ? ['Mèo', 'meo'] : null;
  if (pet) {
    const [row] = await m.query<{ id: string }[]>(`
      INSERT INTO pet_types(name, slug) VALUES ($1,$2)
      ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name RETURNING id`, pet);
    await m.query(`INSERT INTO product_pet_types(product_id, pet_type_id)
      VALUES ($1,$2) ON CONFLICT DO NOTHING`, [productId, row!.id]);
  }
}

/** Admin/seed only: set available stock while preserving existing reservations. */
export async function syncVariantInventory(m: EntityManager, variantId: string): Promise<void> {
  const [variant] = await m.query<{ stock: number | null }[]>(
    'SELECT stock FROM product_variants WHERE id=$1 FOR UPDATE', [variantId]);
  if (!variant) return;
  const [inv] = await m.query<{ quantity_reserved: number }[]>(
    'SELECT quantity_reserved FROM inventories WHERE variant_id=$1 FOR UPDATE', [variantId]);
  if (variant.stock === null) {
    if (inv && inv.quantity_reserved > 0) throw conflict('STOCK_RESERVED', 'Không thể bỏ quản lý kho khi còn hàng đang giữ');
    await m.query('DELETE FROM inventories WHERE variant_id=$1', [variantId]);
    return;
  }
  if (!Number.isSafeInteger(variant.stock) || variant.stock < 0) throw badRequest('INVALID_STOCK', 'Tồn kho không hợp lệ');
  await m.query(`INSERT INTO inventories(variant_id, quantity_on_hand)
    VALUES($1,$2) ON CONFLICT(variant_id) DO UPDATE
      SET quantity_on_hand = EXCLUDED.quantity_on_hand + inventories.quantity_reserved`,
    [variantId, variant.stock]);
}
