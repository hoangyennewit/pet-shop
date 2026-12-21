import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { ProductRow } from './interfaces/product-row.interface.js';

@Injectable()
export class ProductRepository {
  constructor(private readonly dataSource: DataSource) {}

  findActiveProducts(includeHidden = false): Promise<ProductRow[]> {
    return this.dataSource.manager.query<ProductRow[]>(
      `SELECT p.id::text AS id,
              selected_variant.id::text AS "variantId",
              selected_variant.sku,
              p.name,
              c.name AS category,
              c.slug AS "categorySlug",
              b.name AS brand,
              pets.slugs AS "petTypeSlugs",
              ages.slugs AS "ageStageSlugs",
              needs.groups AS "usageNeedGroups",
              selected_variant.price::float8 AS price,
              CASE
                WHEN selected_variant.compare_at_price > selected_variant.price
                THEN selected_variant.compare_at_price::float8
                ELSE NULL
              END AS "originalPrice",
              selected_variant.stock,
              selected_image.url AS image,
              selected_variant.variant_name AS "variantLabel",
              p.status::text AS status
         FROM products p
         JOIN categories c ON c.id = p.category_id AND c.is_active = TRUE
         LEFT JOIN brands b ON b.id = p.brand_id
         JOIN LATERAL (
           SELECT v.id, v.sku, v.variant_name, v.price, v.compare_at_price,
                  COALESCE(i.quantity_on_hand - i.quantity_reserved, 0)::int AS stock
             FROM product_variants v
             LEFT JOIN inventories i ON i.variant_id = v.id
            WHERE v.product_id = p.id AND v.is_active = TRUE
            ORDER BY (COALESCE(i.quantity_on_hand - i.quantity_reserved, 0) > 0) DESC,
                     v.price, v.created_at
            LIMIT 1
         ) selected_variant ON TRUE
         LEFT JOIN LATERAL (
           SELECT array_agg(pt.slug ORDER BY pt.sort_order) AS slugs
             FROM product_pet_types ppt
             JOIN pet_types pt ON pt.id = ppt.pet_type_id
            WHERE ppt.product_id = p.id
         ) pets ON TRUE
         LEFT JOIN LATERAL (
           SELECT array_agg(ast.slug ORDER BY ast.sort_order) AS slugs
             FROM product_age_stages pas
             JOIN age_stages ast ON ast.id = pas.age_stage_id
            WHERE pas.product_id = p.id
         ) ages ON TRUE
         LEFT JOIN LATERAL (
           SELECT array_agg(DISTINCT un.need_group ORDER BY un.need_group) AS groups
             FROM product_usage_needs pun
             JOIN usage_needs un ON un.id = pun.usage_need_id
            WHERE pun.product_id = p.id AND un.need_group IS NOT NULL
         ) needs ON TRUE
         LEFT JOIN LATERAL (
           SELECT pi.url
             FROM product_images pi
            WHERE pi.product_id = p.id
            ORDER BY pi.is_primary DESC, pi.sort_order
            LIMIT 1
         ) selected_image ON TRUE
        WHERE ($1::boolean OR p.status = 'ACTIVE')
        ORDER BY p.sold_count DESC, p.avg_rating DESC, p.created_at DESC`,
      [includeHidden],
    );
  }
}
