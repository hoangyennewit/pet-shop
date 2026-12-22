import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { SEARCH_CONSTANTS } from '../search.constants.js';
import type { SearchQuery } from '../interfaces/search-query.interface.js';
import type {
  SearchProductItem,
  SearchResult,
} from '../interfaces/search-result.interface.js';
import type { SearchFacets } from '../interfaces/facet.interface.js';
import { QueryNormalizer } from '../utils/query-normalizer.js';

type Synonym = { group_key: string; term_norm: string };
type QueryGroup = {
  term: string;
  terms: string[];
  scope: 'pet' | 'catalog' | 'full';
};
type SearchRows = {
  items: Record<string, any>[];
  total: number;
  match_type: string;
  facets: SearchFacets;
};

@Injectable()
export class PostgresSearchEngine {
  constructor(private readonly dataSource: DataSource) {}

  async search(query: SearchQuery): Promise<SearchResult> {
    const normalizedQuery = QueryNormalizer.normalize(query.query);
    if (!normalizedQuery) {
      return {
        query: query.query, normalizedQuery, items: [], total: 0,
        page: query.page, limit: query.limit, totalPages: 0,
        matchType: 'NONE', fallbackUsed: false,
        facets: { categories: [], brands: [], petTypes: [] },
      };
    }

    const synonyms: Synonym[] = await this.dataSource.query(
      'SELECT group_key, term_norm FROM search_synonyms WHERE term_norm <> $1',
      [''],
    );
    let groups = this.buildGroups(normalizedQuery, synonyms);
    let result = await this.runSearch(query, normalizedQuery, groups);
    let correctedQuery: string | undefined;

    // Chỉ thử sửa lỗi chính tả nếu không có kết quả trực tiếp.
    if (result.total === 0) {
      const corrected = await this.correct(groups);
      if (corrected) {
        groups = this.buildGroups(corrected, synonyms);
        const retry = await this.runSearch(query, corrected, groups);
        if (retry.total > 0) {
          result = retry;
          correctedQuery = corrected;
        }
      }
    }

    const items = result.items.map((row): SearchProductItem => ({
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
      matchType: correctedQuery ? 'SIMILAR' : row.match_type,
    }));

    return {
      query: query.query, normalizedQuery,
      ...(correctedQuery ? { correctedQuery } : {}),
      items,
      total: result.total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(result.total / query.limit),
      matchType: correctedQuery ? 'SIMILAR' : result.match_type,
      fallbackUsed: false,
      facets: result.facets,
    };
  }

  /**
   * Tách câu thành các ý, ưu tiên cụm đồng nghĩa dài nhất
   * (ví dụ "wet food", "sữa tắm").
   * Mỗi ý là OR giữa các cách gọi, các ý kết hợp bằng AND.
   */
  private buildGroups(normalized: string, synonyms: Synonym[]): QueryGroup[] {
    const byTerm = new Map<string, Set<string>>();
    const byKey = new Map<string, Set<string>>();
    let maxWords = 1;
    for (const s of synonyms) {
      const term = s.term_norm;
      if (!term) continue;
      const keys = byTerm.get(term) ?? new Set<string>();
      keys.add(s.group_key);
      byTerm.set(term, keys);
      const terms = byKey.get(s.group_key) ?? new Set<string>();
      terms.add(term);
      byKey.set(s.group_key, terms);
      maxWords = Math.max(maxWords, term.split(' ').length);
    }

    const words = QueryNormalizer.tokenize(normalized);
    const groups: QueryGroup[] = [];
    const petKeys = new Set(['cho', 'meo']);
    for (let i = 0; i < words.length;) {
      // "cho" trong "sữa tắm cho mèo", "thức ăn cho chó" là giới từ.
      if (words[i] === 'cho' && i + 1 < words.length &&
          [...(byTerm.get(words[i + 1]!) ?? [])].some((key) => petKeys.has(key))) {
        i++;
        continue;
      }

      let term = words[i]!;
      let width = 1;
      for (let size = Math.min(maxWords, words.length - i); size >= 2; size--) {
        const phrase = words.slice(i, i + size).join(' ');
        if (byTerm.has(phrase)) {
          term = phrase;
          width = size;
          break;
        }
      }

      const keys = [...(byTerm.get(term) ?? [])];
      const isPet = keys.some((key) => petKeys.has(key));
      const selectedKeys = isPet ? keys.filter((key) => petKeys.has(key)) : keys;
      const terms = new Set([term]);
      for (const key of selectedKeys) {
        for (const alternative of byKey.get(key) ?? []) terms.add(alternative);
      }
      groups.push({
        term,
        terms: [...terms],
        scope: isPet ? 'pet' : keys.length ? 'catalog' : 'full',
      });
      i += width;
    }

    return groups;
  }

  /** Sửa từng từ chưa có trong từ điển; không sửa từ đã biết. */
  private async correct(groups: QueryGroup[]): Promise<string | undefined> {
    const unknown = [...new Set(groups.filter(
      (g) => g.scope === 'full' && g.term.length >= 4,
    ).map((g) => g.term))];
    if (unknown.length === 0) return undefined;

    // Ngưỡng chặt hơn tìm gợi ý, tránh đoán sai với từ nhập ngắn.
    const rows: { original: string; word: string }[] = await this.dataSource.query(
      `
      SELECT t.original, best.word
      FROM unnest($1::text[]) AS t(original)
      CROSS JOIN LATERAL (
        SELECT v.word
        FROM search_vocabulary v
        WHERE similarity(v.word, t.original) >= $2::real
        ORDER BY similarity(v.word, t.original) DESC, v.freq DESC, v.word
        LIMIT 1
      ) best
      WHERE best.word <> t.original
      `,
      [unknown, Math.max(0.45, SEARCH_CONSTANTS.TYPO_SIMILARITY_THRESHOLD)],
    );
    if (rows.length === 0) return undefined;
    const changes = new Map(rows.map((row) => [row.original, row.word]));
    return groups.map((g) => changes.get(g.term) ?? g.term).join(' ');
  }

  private async runSearch(query: SearchQuery, normalized: string, groups: QueryGroup[]): Promise<SearchRows> {
    // Chỉ nội suy những biểu thức ORDER BY được khai báo cố định.
    const sort = query.sortBy === 'price_asc' ? 'min_price ASC, score DESC' :
      query.sortBy === 'price_desc' ? 'max_price DESC, score DESC' :
      query.sortBy === 'popular' ? 'sold_count DESC, score DESC' :
      query.sortBy === 'newest' ? 'created_at DESC, score DESC' :
      'score DESC, sold_count DESC, avg_rating DESC';

    const [result]: SearchRows[] = await this.dataSource.query(
      `
      WITH query_groups AS (
        SELECT *
        FROM jsonb_to_recordset($1::jsonb)
          AS g(term text, terms text[], scope text)
      ), documents AS (
        SELECT d.*,
          ' ' || COALESCE(d.name_norm, '') || ' ' AS name_words,
          ' ' || COALESCE(d.category_norm, '') || ' ' AS category_words,
          ' ' || COALESCE(search_normalize(d.brand_name), '') || ' ' AS brand_words,
          ' ' || COALESCE(search_normalize(d.slug), '') || ' ' AS slug_words,
          ' ' || COALESCE(d.search_text, '') || ' ' AS full_words
        FROM product_search_docs d
        WHERE ($3::uuid IS NULL OR $3 = ANY(d.category_path_ids))
          AND ($4::text IS NULL OR $4 = ANY(d.category_path_slugs))
          AND ($5::uuid IS NULL OR d.brand_id = $5)
          AND ($6::text IS NULL OR d.brand_slug = $6)
          AND ($7::uuid IS NULL OR $7 = ANY(d.pet_type_ids))
          AND ($8::text IS NULL OR $8 = ANY(d.pet_type_slugs))
          AND ($9::numeric IS NULL OR d.max_price >= $9)
          AND ($10::numeric IS NULL OR d.min_price <= $10)
          AND ($11::boolean IS NULL OR d.in_stock = $11)
      ), ranked AS (
        SELECT d.*,
          CASE
            WHEN d.name_norm = $2::text THEN 100
            WHEN strpos(d.name_words, ' ' || $2::text || ' ') > 0 THEN 96
            ELSE ROUND(matched.average_score, 2)
          END AS score,
          CASE
            WHEN d.name_norm = $2::text THEN 'EXACT'
            WHEN strpos(d.name_words, ' ' || $2::text || ' ') > 0 THEN 'PARTIAL'
            WHEN strpos(d.category_words, ' ' || $2::text || ' ') > 0 THEN 'CATEGORY'
            WHEN strpos(d.full_words, ' ' || $2::text || ' ') > 0 THEN 'PARTIAL'
            ELSE 'SIMILAR'
          END AS match_type
        FROM documents d
        CROSS JOIN LATERAL (
          SELECT COUNT(*) AS group_count,
                 MIN(hit.score) AS min_score,
                 AVG(hit.score) AS average_score
          FROM query_groups g
          CROSS JOIN LATERAL (
            SELECT COALESCE(MAX(CASE
              -- Loài thú cưng chỉ khớp dimension, không nhầm "cho mèo" với chó.
              WHEN g.scope = 'pet' THEN
                CASE WHEN EXISTS (
                  SELECT 1 FROM unnest(d.pet_type_names || d.pet_type_slugs) AS p(value)
                  WHERE search_normalize(p.value) = a.term
                ) THEN CASE WHEN a.term = g.term THEN 93 ELSE 87 END ELSE 0 END
              WHEN strpos(d.name_words, ' ' || a.term || ' ') > 0
                THEN CASE WHEN a.term = g.term THEN 94 ELSE 89 END
              WHEN strpos(d.category_words, ' ' || a.term || ' ') > 0
                THEN CASE WHEN a.term = g.term THEN 91 ELSE 86 END
              WHEN strpos(d.brand_words, ' ' || a.term || ' ') > 0
                THEN CASE WHEN a.term = g.term THEN 90 ELSE 85 END
              WHEN strpos(d.slug_words, ' ' || a.term || ' ') > 0
                THEN CASE WHEN a.term = g.term THEN 84 ELSE 79 END
              -- Không mở rộng từ đồng nghĩa vào mô tả chung, hướng dẫn hay phí ship.
              WHEN g.scope = 'full' AND strpos(d.full_words, ' ' || a.term || ' ') > 0
                THEN 68
              ELSE 0
            END), 0) AS score
            FROM unnest(g.terms) AS a(term)
          ) hit
        ) matched
        WHERE matched.group_count > 0 AND matched.min_score > 0
      ), page_rows AS (
        SELECT * FROM ranked
        ORDER BY ${sort}, product_id
        OFFSET $12::int LIMIT $13::int
      ), category_facets AS (
        SELECT category_id AS id, category_name AS name, category_slug AS slug,
               COUNT(*)::int AS count
        FROM ranked WHERE category_id IS NOT NULL
        GROUP BY category_id, category_name, category_slug
      ), brand_facets AS (
        SELECT brand_id AS id, brand_name AS name, brand_slug AS slug, COUNT(*)::int AS count
        FROM ranked WHERE brand_id IS NOT NULL AND brand_slug IS NOT NULL
        GROUP BY brand_id, brand_name, brand_slug
      ), pet_facets AS (
        SELECT p.id, p.name, p.slug, COUNT(DISTINCT r.product_id)::int AS count
        FROM ranked r
        CROSS JOIN LATERAL unnest(r.pet_type_ids, r.pet_type_names, r.pet_type_slugs)
          AS p(id, name, slug)
        WHERE p.id IS NOT NULL
        GROUP BY p.id, p.name, p.slug
      )
      SELECT
        (SELECT COUNT(*)::int FROM ranked) AS total,
        COALESCE((SELECT match_type FROM ranked ORDER BY score DESC, product_id LIMIT 1), 'NONE') AS match_type,
        COALESCE((
          SELECT jsonb_agg(
            to_jsonb(p) - ARRAY['name_words','category_words','brand_words','slug_words','full_words']
            ORDER BY ${sort}, product_id
          ) FROM page_rows p
        ), '[]'::jsonb) AS items,
        jsonb_build_object(
          'categories', COALESCE((SELECT jsonb_agg(c ORDER BY count DESC, name) FROM category_facets c), '[]'::jsonb),
          'brands', COALESCE((SELECT jsonb_agg(b ORDER BY count DESC, name) FROM brand_facets b), '[]'::jsonb),
          'petTypes', COALESCE((SELECT jsonb_agg(p ORDER BY count DESC, name) FROM pet_facets p), '[]'::jsonb)
        ) AS facets
      `,
      [
        JSON.stringify(groups), normalized,
        query.categoryId ?? null, query.categorySlug ?? null,
        query.brandId ?? null, query.brandSlug ?? null,
        query.petTypeId ?? null, query.petTypeSlug ?? null,
        query.minPrice ?? null, query.maxPrice ?? null, query.inStock ?? null,
        (query.page - 1) * query.limit, query.limit,
      ],
    );
    return result!;
  }

  async suggest(query: string, limit = 8): Promise<string[]> {
    const normalized = QueryNormalizer.normalize(query);
    if (!normalized) return [];
    const rows: { display: string }[] = await this.dataSource.query(
      `
      SELECT display FROM search_vocabulary
      WHERE word LIKE $1::text || '%'
         OR (char_length($1::text) >= 3 AND similarity(word, $1::text) >= $3::real)
      ORDER BY CASE WHEN word LIKE $1::text || '%' THEN 0 ELSE 1 END,
        similarity(word, $1::text) DESC, freq DESC, word
      LIMIT $2::int
      `,
      [normalized, Math.max(1, Math.min(20, limit)), SEARCH_CONSTANTS.TYPO_SIMILARITY_THRESHOLD],
    );
    return rows.map((row) => row.display);
  }

  /** Giữ phương thức cũ cho các nơi khác muốn lấy facet riêng. */
  async getFacets(query: string): Promise<SearchFacets> {
    return (await this.search({ query, page: 1, limit: 1 })).facets;
  }
}