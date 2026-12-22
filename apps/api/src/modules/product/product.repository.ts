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
              COALESCE(b.name, NULLIF(p.brand, '')) AS brand,
              COALESCE(pets.slugs, ARRAY[CASE p.species WHEN 'dog' THEN 'cho' WHEN 'cat' THEN 'meo' ELSE p.species END]) AS "petTypeSlugs",
              ages.slugs AS "ageStageSlugs",
              needs.groups AS "usageNeedGroups",
              selected_variant.price::float8 AS price,
              CASE
                WHEN selected_variant.old_price > selected_variant.price
                THEN selected_variant.old_price::float8
                ELSE NULL
              END AS "originalPrice",
              selected_variant.stock,
              COALESCE(selected_image.url, p.images ->> 0) AS image,
              selected_variant.variant_label AS "variantLabel",
              p.status::text AS status
         FROM products p
         JOIN categories c ON c.id = p."categoryId" AND c.is_active = TRUE
         LEFT JOIN brands b ON b.id = p.brand_id
         JOIN LATERAL (
           SELECT v.id, v.sku, v.label AS variant_label, v.price, v."oldPrice" AS old_price,
                  v.stock AS stock
             FROM product_variants v
             LEFT JOIN inventories i ON i.variant_id = v.id
            WHERE v."productId" = p.id AND v.active = TRUE
            ORDER BY (v.stock IS NULL OR v.stock > 0) DESC,
                     v.price, v.created_at
            LIMIT 1
         ) selected_variant ON TRUE
         LEFT JOIN LATERAL (
           SELECT array_agg(pt.slug::text ORDER BY pt.sort_order) AS slugs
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
        ORDER BY p."soldCount" DESC, p.avg_rating DESC, p."createdAt" DESC`,
      [includeHidden],
    );
  }
}