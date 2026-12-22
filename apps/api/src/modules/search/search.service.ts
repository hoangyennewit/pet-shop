import {
  Injectable,
  Logger,
} from '@nestjs/common';

import { DataSource } from 'typeorm';

import { PostgresSearchEngine } from './engines/postgres-search.engine.js';
import { SearchQuery } from './interfaces/search-query.interface.js';
import { SearchResult } from './interfaces/search-result.interface.js';
import { SearchSuggestion } from './interfaces/search-result.interface.js';
import { QueryNormalizer } from './utils/query-normalizer.js';

@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly searchEngine: PostgresSearchEngine,
  ) {}

  async search(
    query: SearchQuery,
    userId?: string,
  ): Promise<SearchResult> {
    const normalized = QueryNormalizer.normalize(query.query);

    if (!normalized) {
      return {
        query: query.query,
        normalizedQuery: '',
        items: [],
        total: 0,
        page: query.page,
        limit: query.limit,
        totalPages: 0,
        matchType: 'NONE',
        fallbackUsed: false,
        facets: {
          categories: [],
          brands: [],
          petTypes: [],
        },
      };
    }

    const result = await this.searchEngine.search(query);

    await this.saveSearchHistory(
      query.query,
      normalized,
      result.total,
      result.matchType,
      result.items[0]?.productId,
      userId,
    );

    if (result.total === 0 && !query.categoryId && !query.categorySlug && !query.brandId && !query.brandSlug && !query.petTypeId && !query.petTypeSlug && query.minPrice == null && query.maxPrice == null && query.inStock == null) {
      const fallback = await this.findCategoryFallback(query, normalized);

      if (fallback.length > 0) {
        result.items = fallback;
        result.total = fallback.length;
        result.totalPages = Math.ceil(fallback.length / query.limit);
        result.matchType = 'CATEGORY';
        result.fallbackUsed = true;
      }
    }

    return result;
  }

  async suggest(query: string, limit = 8): Promise<SearchSuggestion[]> {
    const normalized = QueryNormalizer.normalize(query);

    if (!normalized) {
      return [];
    }

    const suggestions = await this.searchEngine.suggest(
      query,
      Math.min(limit, 20),
    );

    return suggestions.map((text) => ({
      text,
      normalized: QueryNormalizer.normalize(text),
      type: 'CORRECTION',
      score: 1,
    }));
  }

  async recordProductView(
    userId: string,
    productId: string,
  ): Promise<void> {
    await this.dataSource.query(
      `
      INSERT INTO product_views(user_id, product_id, viewed_at)
      VALUES ($1, $2, NOW())
      `,
      [userId, productId],
    );
  }

  async getPersonalizedRecommendations(
    userId: string,
    limit = 10,
  ): Promise<any[]> {
    const rows = await this.dataSource.query(
      `
      WITH interests AS (
        SELECT
          d.category_id,
          COUNT(*) * 3 AS weight
        FROM product_views v
        JOIN product_search_docs d ON d.product_id = v.product_id
        WHERE v.user_id = $1
          AND v.viewed_at >= NOW() - INTERVAL '90 days'
        GROUP BY d.category_id

        UNION ALL

        SELECT
          d.category_id,
          COUNT(*) * 2 AS weight
        FROM search_queries q
        JOIN product_search_docs d ON d.product_id = q.top_product_id
        WHERE q.user_id = $1
          AND q.created_at >= NOW() - INTERVAL '90 days'
        GROUP BY d.category_id

        UNION ALL

        SELECT
          p."categoryId",
          SUM(oi.quantity) * 5 AS weight
        FROM orders o
        JOIN order_items oi ON oi."orderId" = o.id
        JOIN products p ON p.slug = oi."productSlug"
        WHERE o."userId" = $1 AND o.status = 'delivered'
        GROUP BY p."categoryId"
      ),
      ranked_interests AS (
        SELECT category_id, SUM(weight) AS score
        FROM interests
        GROUP BY category_id
      )
      SELECT d.*
      FROM product_search_docs d
      JOIN ranked_interests i ON i.category_id = d.category_id
      WHERE d.product_id NOT IN (
        SELECT product_id
        FROM product_views
        WHERE user_id = $1
      )
      ORDER BY i.score DESC, d.sold_count DESC
      LIMIT $2
      `,
      [userId, limit],
    );

    return rows;
  }

  private async saveSearchHistory(
    queryRaw: string,
    queryNorm: string,
    resultCount: number,
    matchType: string,
    topProductId?: string,
    userId?: string,
  ): Promise<void> {
    try {
      await this.dataSource.query(
        `
        INSERT INTO search_queries (
          user_id,
          query_raw,
          query_norm,
          result_count,
          match_type,
          top_product_id
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        `,
        [
          userId ?? null,
          queryRaw,
          queryNorm,
          resultCount,
          matchType,
          topProductId ?? null,
        ],
      );
    } catch (error) {
      this.logger.error('Unable to save search history.', error);
    }
  }

  private async findCategoryFallback(
    query: SearchQuery,
    normalized: string,
  ): Promise<any[]> {
    const rows = await this.dataSource.query(
      `
      SELECT d.*
      FROM product_search_docs d
      WHERE
        d.category_norm LIKE '%' || search_normalize($1) || '%'
        OR d.search_text % search_normalize($1)
      ORDER BY
        similarity(d.search_text, search_normalize($1)) DESC,
        d.sold_count DESC,
        d.avg_rating DESC
      LIMIT $2
      `,
      [normalized, query.limit],
    );

    return rows.map((row: any) => ({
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
      score: 0,
      matchType: 'CATEGORY',
    }));
  }
}