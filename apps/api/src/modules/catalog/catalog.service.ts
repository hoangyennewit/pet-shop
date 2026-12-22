import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { PRODUCT_TYPES, SPECIES, pageQuerySchema, type CategoryDto, type Paginated, type ProductDto, type ProductSuggestionDto } from '@pet-shop/shared';
import { z } from 'zod';
import { notFound } from '../../common/errors.js';
import { escapeLike, paginated } from '../../common/utils/pagination.js';
import { Category, Product } from '../../database/entities.js';

export const productQuerySchema = pageQuerySchema.extend({
  species: z.enum(SPECIES).optional(),
  category: z.string().trim().min(1).max(60).optional(),
  type: z.enum(PRODUCT_TYPES).optional(),
  q: z.string().trim().min(1).max(100).optional(),
  brand: z.string().trim().min(1).max(100).optional(),
  ageStage: z.string().trim().min(1).max(60).optional(),
  usageNeed: z.string().trim().min(1).max(60).optional(),
  minPrice: z.coerce.number().int().min(0).max(1_000_000_000).optional(),
  maxPrice: z.coerce.number().int().min(0).max(1_000_000_000).optional(),
  inStock: z.enum(['true', 'false']).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'popular']).default('newest'),
});
export type ProductQuery = z.infer<typeof productQuerySchema>;

const MIN_PRICE_SQL = '(SELECT MIN(v."price") FROM "product_variants" v WHERE v."productId" = p."id")';
/** Số lượng đã bán, không tính đơn hủy. */
export const SOLD_SQL = `(SELECT COALESCE(SUM(oi."quantity"), 0) FROM "order_items" oi
  JOIN "orders" o ON o."id" = oi."orderId" AND o."status" <> 'cancelled' WHERE oi."productSlug" = p."slug")`;
/** Danh mục (và danh mục cha nếu có) không bị ẩn. */
export const VISIBLE_CATEGORY_SQL = `EXISTS (SELECT 1 FROM "categories" vc LEFT JOIN "categories" vp ON vp."id" = vc."parentId"
  WHERE vc."id" = p."categoryId" AND vc."active" AND COALESCE(vp."active", true))`;
const RELATED_LIMIT = 8;
/** Độ giống tối thiểu để chấp nhận từ khóa gõ sai. */
const TYPO_THRESHOLD = 0.4;

@Injectable()
export class CatalogService {
  constructor(
    @InjectRepository(Category) private readonly categories: Repository<Category>,
    @InjectRepository(Product) private readonly products: Repository<Product>,
  ) {}

  async listCategories(): Promise<CategoryDto[]> {
    const rows = await this.categories.find({ order: { position: 'ASC', name: 'ASC' } });
    const hidden = new Set(rows.filter((c) => !c.active).map((c) => c.id));
    return rows.filter((c) => c.active && !(c.parentId && hidden.has(c.parentId))).map(toCategoryDto);
  }

  async list(q: ProductQuery, userId?: string): Promise<Paginated<ProductDto>> {
    const synonyms: string[] = q.q
      ? (await this.products.query(`SELECT "synonym" FROM "search_synonyms" WHERE "term" = lower(unaccent($1))`, [q.q])).map(
          (r: { synonym: string }) => r.synonym,
        )
      : [];
    let qb = this.filtered(q, synonyms, false);
    let total = await qb.clone().getCount();
    // Không khớp chữ nào: thử lại với so khớp gần đúng (gõ sai chính tả).
    if (!total && q.q) {
      qb = this.filtered(q, synonyms, true);
      total = await qb.clone().getCount();
    }

    // Bước 1: lấy id đã sắp xếp + phân trang; bước 2: nạp đầy đủ quan hệ theo id.
    qb.select('p.id', 'id').addSelect(MIN_PRICE_SQL, 'minPrice').addSelect(SOLD_SQL, 'sold');
    if (q.sort === 'price_asc') qb.orderBy('"minPrice"', 'ASC');
    else if (q.sort === 'price_desc') qb.orderBy('"minPrice"', 'DESC');
    else if (q.sort === 'popular') qb.orderBy('"sold"', 'DESC');
    else qb.orderBy('p.createdAt', 'DESC');
    qb.addOrderBy('p.id', 'ASC').offset((q.page - 1) * q.pageSize).limit(q.pageSize);

    const rows = await qb.getRawMany<{ id: string }>();
    const items = await this.loadByIds(rows.map((r) => r.id));
    if (q.q && q.page === 1) {
      await this.products.query(
        `INSERT INTO "search_queries" ("userId", "query", "resultCount", "topProductId") VALUES ($1, $2, $3, $4)`,
        [userId ?? null, q.q, total, items[0]?.id ?? null],
      );
    }
    return paginated(items, total, q.page, q.pageSize);
  }

  private filtered(q: ProductQuery, synonyms: string[], fuzzy: boolean) {
    const qb = this.products.createQueryBuilder('p').innerJoin('p.category', 'c').where('p.active = true').andWhere(VISIBLE_CATEGORY_SQL);
    if (q.species) qb.andWhere('p.species = :species', { species: q.species });
    if (q.type) qb.andWhere('p.type = :type', { type: q.type });
    if (q.category) {
      qb.andWhere(
        '(c.slug = :category OR c."parentId" = (SELECT "id" FROM "categories" WHERE "slug" = :category))',
        { category: q.category },
      );
    }
    if (q.brand) qb.andWhere('lower(p.brand) = lower(:brand)', { brand: q.brand });
    if (q.ageStage) qb.andWhere('p.ageStage = :ageStage', { ageStage: q.ageStage });
    if (q.usageNeed) qb.andWhere('p.usageNeed = :usageNeed', { usageNeed: q.usageNeed });
    if (q.minPrice !== undefined) qb.andWhere(`${MIN_PRICE_SQL} >= :minPrice`, { minPrice: q.minPrice });
    if (q.maxPrice !== undefined) qb.andWhere(`${MIN_PRICE_SQL} <= :maxPrice`, { maxPrice: q.maxPrice });
    if (q.inStock === 'true') {
      qb.andWhere('EXISTS (SELECT 1 FROM "product_variants" s WHERE s."productId" = p."id" AND (s."stock" IS NULL OR s."stock" > 0))');
    }
    if (q.q) {
      if (fuzzy) {
        qb.andWhere('word_similarity(unaccent(:raw), unaccent(p.name)) > :threshold', { raw: q.q, threshold: TYPO_THRESHOLD });
      } else {
        const params: Record<string, string> = {};
        const clauses = [q.q, ...synonyms].map((term, i) => {
          params[`q${i}`] = `%${escapeLike(term)}%`;
          return `unaccent(p.name) ILIKE unaccent(:q${i}) OR unaccent(p.brand) ILIKE unaccent(:q${i})`;
        });
        qb.andWhere(`(${clauses.join(' OR ')})`, params);
      }
    }
    return qb;
  }

  /** Gợi ý khi gõ: tìm không dấu, tên bắt đầu bằng từ khóa đứng trước. */
  suggest(q: string): Promise<ProductSuggestionDto[]> {
    return this.products.query(
      `SELECT p."slug", p."name" FROM "products" p
        WHERE p."active" AND ${VISIBLE_CATEGORY_SQL}
          AND (unaccent(p."name") ILIKE unaccent($1) OR unaccent(p."brand") ILIKE unaccent($1))
        ORDER BY (unaccent(p."name") ILIKE unaccent($2)) DESC, p."name" LIMIT 8`,
      [`%${escapeLike(q)}%`, `${escapeLike(q)}%`],
    );
  }

  async getBySlug(slug: string): Promise<ProductDto> {
    const product = await this.products.findOne({ where: { slug, active: true }, relations: { category: true, variants: true } });
    const visible = product && (await this.products.createQueryBuilder('p').where('p.id = :id', { id: product.id }).andWhere(VISIBLE_CATEGORY_SQL).getExists());
    if (!product || !visible) throw notFound('PRODUCT_NOT_FOUND', 'Không tìm thấy sản phẩm');
    return toProductDto(product);
  }

  /** Cùng danh mục (ưu tiên cùng loài), tối đa 8. */
  async related(slug: string): Promise<ProductDto[]> {
    const product = await this.products.findOne({ where: { slug, active: true } });
    if (!product) throw notFound('PRODUCT_NOT_FOUND', 'Không tìm thấy sản phẩm');
    const rows = await this.products
      .createQueryBuilder('p')
      .select('p.id', 'id')
      .addSelect('CASE WHEN p.species = :species THEN 0 ELSE 1 END', 'rank')
      .where(`p.active = true AND p.categoryId = :cat AND p.id <> :id AND ${VISIBLE_CATEGORY_SQL}`, { cat: product.categoryId, id: product.id, species: product.species })
      .orderBy('"rank"', 'ASC')
      .addOrderBy('p.createdAt', 'DESC')
      .addOrderBy('p.id', 'ASC')
      .limit(RELATED_LIMIT)
      .getRawMany<{ id: string }>();
    return this.loadByIds(rows.map((r) => r.id));
  }

  /** Thương hiệu (từ sản phẩm và danh sách quản lý), độ tuổi, nhu cầu để dựng bộ lọc. */
  async facets(): Promise<{ brands: string[]; ageStages: string[]; usageNeeds: string[] }> {
    const rows: { kind: string; name: string }[] = await this.products.query(
      `SELECT "kind", "name" FROM "catalog_terms"
       UNION SELECT 'brand', "brand" FROM "products" WHERE "active"
       ORDER BY "kind", "name"`,
    );
    const of = (kind: string) => rows.filter((r) => r.kind === kind).map((r) => r.name);
    return { brands: of('brand'), ageStages: of('ageStage'), usageNeeds: of('usageNeed') };
  }

  async loadByIds(ids: string[]): Promise<ProductDto[]> {
    if (!ids.length) return [];
    const found = await this.products.find({ where: { id: In(ids) }, relations: { category: true, variants: true } });
    const byId = new Map(found.map((p) => [p.id, p]));
    return ids.flatMap((id) => (byId.has(id) ? [toProductDto(byId.get(id)!)] : []));
  }
}

export const toCategoryDto = (c: Category): CategoryDto => ({
  parentId: c.parentId,
  active: c.active,
  id: c.id,
  slug: c.slug,
  name: c.name,
  emoji: c.emoji,
  description: c.description,
});

export function toProductDto(p: Product): ProductDto {
  const variants = [...p.variants]
    .sort((a, b) => a.position - b.position || a.price - b.price)
    .map((v) => ({ id: v.id, label: v.label, price: v.price, oldPrice: v.oldPrice, stock: v.stock }));
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    type: p.type,
    species: p.species,
    category: toCategoryDto(p.category),
    ageStage: p.ageStage,
    usageNeed: p.usageNeed,
    emoji: p.emoji,
    images: p.images,
    sections: p.sections,
    variants,
    minPrice: variants.length ? Math.min(...variants.map((v) => v.price)) : 0,
  };
}
