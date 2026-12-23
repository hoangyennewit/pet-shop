import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

export interface CatalogRow {
  id: string;
  name: string;
  parentId: string | null;
  parentName: string | null;
  slug: string;
  description: string;
  status: 'ACTIVE' | 'HIDDEN';
  displayOrder: number;
  itemCount: number;
}

export interface ProductFacetsRow {
  id: string;
  categorySlug: string;
  ageStageSlugs: string[] | null;
  usageNeedGroups: string[] | null;
}

@Injectable()
export class CatalogRepository {
  constructor(private readonly dataSource: DataSource) {}

  findProductFacets(ids: string[]): Promise<ProductFacetsRow[]> {
    return this.dataSource.manager.query<ProductFacetsRow[]>(
      `SELECT p.id::text AS id, c.slug AS "categorySlug",
              ages.slugs AS "ageStageSlugs",
              needs.groups AS "usageNeedGroups"
         FROM products p
         JOIN categories c ON c.id = p."categoryId"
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
        WHERE p.id = ANY($1::uuid[])`,
      [ids],
    );
  }

  findCategories(): Promise<CatalogRow[]> {
    return this.dataSource.manager.query<CatalogRow[]>(
      `SELECT c.id::text AS id, c.name, c.parent_id::text AS "parentId",
              parent.name AS "parentName", c.slug,
              c.position AS "displayOrder",
              CASE WHEN c.is_active THEN 'ACTIVE' ELSE 'HIDDEN' END AS status,
              (SELECT count(*)::int FROM products p WHERE p."categoryId" = c.id) AS "itemCount",
              c.description AS description
         FROM categories c
         LEFT JOIN categories parent ON parent.id = c.parent_id
        ORDER BY c.position, c.name`,
    );
  }

  findBrands(): Promise<CatalogRow[]> {
    return this.dataSource.manager.query<CatalogRow[]>(
      `SELECT b.id::text AS id, b.name, NULL::text AS "parentId",
              NULL::text AS "parentName", b.slug, COALESCE(b.origin, '') AS description,
              'ACTIVE'::text AS status, 0 AS "displayOrder",
              (SELECT count(*)::int FROM products p WHERE p.brand_id = b.id) AS "itemCount"
         FROM brands b
        ORDER BY b.name`,
    );
  }

  findPetTypes(): Promise<CatalogRow[]> {
    return this.findSimpleRows(
      `SELECT pt.id::text AS id, pt.name, NULL::text AS "parentId",
              NULL::text AS "parentName", pt.slug, ''::text AS description,
              'ACTIVE'::text AS status, pt.sort_order AS "displayOrder",
              (SELECT count(*)::int FROM product_pet_types ppt WHERE ppt.pet_type_id = pt.id) AS "itemCount"
         FROM pet_types pt
        ORDER BY pt.sort_order, pt.name`,
    );
  }

  findAgeStages(): Promise<CatalogRow[]> {
    return this.findSimpleRows(
      `SELECT a.id::text AS id, a.name, NULL::text AS "parentId",
              NULL::text AS "parentName", a.slug, ''::text AS description,
              'ACTIVE'::text AS status, a.sort_order AS "displayOrder",
              (SELECT count(*)::int FROM product_age_stages pas WHERE pas.age_stage_id = a.id) AS "itemCount"
         FROM age_stages a
        ORDER BY a.sort_order, a.name`,
    );
  }

  findUsageNeeds(): Promise<CatalogRow[]> {
    return this.findSimpleRows(
      `SELECT n.id::text AS id, n.name, NULL::text AS "parentId",
              NULL::text AS "parentName", n.slug, COALESCE(n.description, '') AS description,
              'ACTIVE'::text AS status, 0 AS "displayOrder",
              (SELECT count(*)::int FROM product_usage_needs pun WHERE pun.usage_need_id = n.id) AS "itemCount"
         FROM usage_needs n
        ORDER BY n.name`,
    );
  }

  private findSimpleRows(query: string): Promise<CatalogRow[]> {
    return this.dataSource.manager.query<CatalogRow[]>(query);
  }
}