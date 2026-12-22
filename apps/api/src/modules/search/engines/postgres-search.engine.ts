import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { SEARCH_CONSTANTS } from '../search.constants.js';
import { SearchQuery } from '../interfaces/search-query.interface.js';
import {
  SearchProductItem,
  SearchResult,
} from '../interfaces/search-result.interface.js';
import { SearchFacets } from '../interfaces/facet.interface.js';
import { QueryNormalizer } from '../utils/query-normalizer.js';

@Injectable()
export class PostgresSearchEngine {
  constructor(private readonly dataSource: DataSource) {}

  async search(query: SearchQuery): Promise<SearchResult> {
    const normalizedQuery = QueryNormalizer.normalize(query.query);

    const offset = (query.page - 1) * query.limit;

    const params: unknown[] = [
      normalizedQuery,
      query.categoryId ?? null,
      query.categorySlug ?? null,
      query.brandId ?? null,
      query.brandSlug ?? null,
      query.petTypeId ?? null,
      query.petTypeSlug ?? null,
      query.minPrice ?? null,
      query.maxPrice ?? null,
      query.inStock ?? null,
      SEARCH_CONSTANTS.SIMILARITY_THRESHOLD,
      offset,
      query.limit,
    ];

    const candidateSql = `
      WITH q AS (
        SELECT
          $1::text AS query_norm,
          search_normalize($1::text) AS normalized
      ),
      synonym_terms AS (
        SELECT DISTINCT search_normalize(s.term) AS term_norm
        FROM search_synonyms s
        WHERE s.group_key IN (
          SELECT DISTINCT s2.group_key
          FROM search_synonyms s2, q
          WHERE s2.term_norm = q.normalized
        )
      ),
      corrected AS (
        SELECT v.word, v.display
        FROM search_vocabulary v, q
        WHERE v.word % q.normalized
          AND similarity(v.word, q.normalized) >= $11
        ORDER BY similarity(v.word, q.normalized) DESC, v.freq DESC
        LIMIT 1
      ),
      candidates AS (
        SELECT
          d.*,
          CASE
            WHEN d.name_norm = q.normalized THEN 100
            WHEN d.name_norm LIKE '%' || q.normalized || '%' THEN 90
            WHEN d.search_text LIKE '%' || q.normalized || '%' THEN 80
            WHEN d.search_text LIKE '%' || c.word || '%' THEN 75
            WHEN d.search_text LIKE '%' || s.term_norm || '%' THEN 70
            WHEN d.search_text % q.normalized THEN 60
            WHEN d.category_norm LIKE '%' || q.normalized || '%' THEN 55
            ELSE 0
          END AS score,
          CASE
            WHEN d.name_norm = q.normalized THEN 'EXACT'
            WHEN d.name_norm LIKE '%' || q.normalized || '%' THEN 'PARTIAL'
            WHEN d.search_text LIKE '%' || q.normalized || '%' THEN 'PARTIAL'
            WHEN d.search_text % q.normalized THEN 'SIMILAR'
            WHEN d.category_norm LIKE '%' || q.normalized || '%' THEN 'CATEGORY'
            ELSE 'SIMILAR'
          END AS match_type
        FROM product_search_docs d
        CROSS JOIN q
        LEFT JOIN corrected c ON true
        LEFT JOIN synonym_terms s ON true
        WHERE
          (
            d.search_text LIKE '%' || q.normalized || '%'
            OR d.search_text % q.normalized
            OR d.name_norm LIKE '%' || q.normalized || '%'
            OR d.category_norm LIKE '%' || q.normalized || '%'
            OR d.search_text LIKE '%' || c.word || '%'
            OR d.search_text LIKE '%' || s.term_norm || '%'
          )
          AND ($2::uuid IS NULL OR $2 = ANY(d.category_path_ids))
          AND ($3::text IS NULL OR $3 = ANY(d.category_path_slugs))
          AND ($4::uuid IS NULL OR d.brand_id = $4)
          AND ($5::text IS NULL OR d.brand_slug = $5)
          AND ($6::uuid IS NULL OR $6 = ANY(d.pet_type_ids))
          AND ($7::text IS NULL OR $7 = ANY(d.pet_type_slugs))
          AND ($8::numeric IS NULL OR d.max_price >= $8)
          AND ($9::numeric IS NULL OR d.min_price <= $9)
          AND ($10::boolean IS NULL OR d.in_stock = $10)
      ), ranked AS (
        SELECT DISTINCT ON (product_id) * FROM candidates
        WHERE score > 0
        ORDER BY product_id, score DESC
      )`;
    const sort = query.sortBy === 'price_asc' ? 'min_price ASC, score DESC' :
      query.sortBy === 'price_desc' ? 'max_price DESC, score DESC' :
      query.sortBy === 'popular' ? 'sold_count DESC, score DESC' :
      query.sortBy === 'newest' ? 'created_at DESC, score DESC' :
      'score DESC, sold_count DESC, avg_rating DESC';
    const result = await this.dataSource.query(
      `${candidateSql} SELECT * FROM ranked ORDER BY ${sort}, product_id OFFSET $12 LIMIT $13`, params);
    const countResult = await this.dataSource.query(
      `${candidateSql} SELECT COUNT(*)::int AS total FROM ranked`, params.slice(0,11));

    const items: SearchProductItem[] = result.map((row: any) => ({
      productId: row.product_id,
      slug: row.slug,
      name: row.name,

      categoryId: row.category_id,
      categoryName: row.category_name,
      categorySlug: row.category_slug,

      categoryPathIds: row.category_path_ids,
      categoryPathSlugs: row.category_path_slugs,
      categoryNorm: row.category_norm,

      brandId: row.brand_id,
      brandName: row.brand_name,
      brandSlug: row.brand_slug,

      minPrice: Number(row.min_price),
      maxPrice: Number(row.max_price),
      inStock: row.in_stock,

      thumbnailUrl: row.thumbnail_url,

      avgRating: Number(row.avg_rating ?? 0),
      reviewCount: Number(row.review_count ?? 0),
      soldCount: Number(row.sold_count ?? 0),

      petTypeIds: row.pet_type_ids,
      petTypeSlugs: row.pet_type_slugs,
      petTypeNames: row.pet_type_names,

      nameNorm: row.name_norm,
      searchText: row.search_text,

      score: Number(row.score),
      matchType: row.match_type,
    }));

    const total = Number(countResult[0]?.total ?? 0);

    return {
      query: query.query,
      normalizedQuery,
      items,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
      matchType: items[0]?.matchType ?? 'NONE',
      fallbackUsed: false,
      facets: await this.getFacets(normalizedQuery),
    };
  }

  async suggest(query: string, limit = 8): Promise<string[]> {
    const normalized = QueryNormalizer.normalize(query);

    if (!normalized) {
      return [];
    }

    const rows = await this.dataSource.query(
      `
      WITH q AS (
        SELECT search_normalize($1::text) AS normalized
      )
      SELECT display
      FROM search_vocabulary, q
      WHERE word LIKE q.normalized || '%'
         OR word % q.normalized
      ORDER BY
        CASE WHEN word LIKE q.normalized || '%' THEN 0 ELSE 1 END,
        similarity(word, q.normalized) DESC,
        freq DESC
      LIMIT $2
      `,
      [normalized, limit],
    );

    return rows.map((row: any) => row.display);
  }

  async getFacets(query: string): Promise<SearchFacets> {
    const rows = await this.dataSource.query(
      `
      SELECT category_id, category_name, category_slug,
             brand_id, brand_name, brand_slug,
             pet_type_ids, pet_type_names
      FROM product_search_docs
      WHERE search_text LIKE '%' || search_normalize($1) || '%'
         OR search_text % search_normalize($1)
      LIMIT 500
      `,
      [query],
    );

    const categoryMap = new Map<string, any>();
    const brandMap = new Map<string, any>();
    const petMap = new Map<string, any>();

    for (const row of rows) {
      if (row.category_id) {
        const item = categoryMap.get(row.category_id) ?? {
          id: row.category_id,
          name: row.category_name,
          slug: row.category_slug,
          count: 0,
        };
        item.count++;
        categoryMap.set(row.category_id, item);
      }

      if (row.brand_id) {
        const item = brandMap.get(row.brand_id) ?? {
          id: row.brand_id,
          name: row.brand_name,
          slug: row.brand_slug,
          count: 0,
        };
        item.count++;
        brandMap.set(row.brand_id, item);
      }

      for (let i = 0; i < (row.pet_type_ids ?? []).length; i++) {
        const id = row.pet_type_ids[i];
        const item = petMap.get(id) ?? {
          id,
          name: row.pet_type_names[i],
          slug: id,
          count: 0,
        };
        item.count++;
        petMap.set(id, item);
      }
    }

    return {
      categories: [...categoryMap.values()],
      brands: [...brandMap.values()],
      petTypes: [...petMap.values()],
    };
  }
}