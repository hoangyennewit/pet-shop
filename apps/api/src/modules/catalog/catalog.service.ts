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
  sort: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
});
export type ProductQuery = z.infer<typeof productQuerySchema>;

const MIN_PRICE_SQL = '(SELECT MIN(v."price") FROM "product_variants" v WHERE v."productId" = p."id")';
const RELATED_LIMIT = 8;

@Injectable()
export class CatalogService {
  constructor(
    @InjectRepository(Category) private readonly categories: Repository<Category>,
    @InjectRepository(Product) private readonly products: Repository<Product>,
  ) {}

  async listCategories(): Promise<CategoryDto[]> {
    const rows = await this.categories.find({ order: { position: 'ASC', name: 'ASC' } });
    return rows.map(toCategoryDto);
  }

  async list(q: ProductQuery): Promise<Paginated<ProductDto>> {
    const qb = this.products
      .createQueryBuilder('p')
      .innerJoin('p.category', 'c')
      .where('p.active = true');
    if (q.species) qb.andWhere('p.species = :species', { species: q.species });
    if (q.type) qb.andWhere('p.type = :type', { type: q.type });
    if (q.category) qb.andWhere('c.slug = :category', { category: q.category });
    if (q.q) qb.andWhere('(unaccent(p.name) ILIKE unaccent(:q) OR unaccent(p.brand) ILIKE unaccent(:q))', { q: `%${escapeLike(q.q)}%` });

    const total = await qb.clone().getCount();

    // Bước 1: lấy id đã sắp xếp + phân trang; bước 2: nạp đầy đủ quan hệ theo id.
    qb.select('p.id', 'id').addSelect(MIN_PRICE_SQL, 'minPrice');
    if (q.sort === 'price_asc') qb.orderBy('"minPrice"', 'ASC');
    else if (q.sort === 'price_desc') qb.orderBy('"minPrice"', 'DESC');
    else qb.orderBy('p.createdAt', 'DESC');
    qb.addOrderBy('p.id', 'ASC').offset((q.page - 1) * q.pageSize).limit(q.pageSize);

    const rows = await qb.getRawMany<{ id: string }>();
    const items = await this.loadByIds(rows.map((r) => r.id));
    return paginated(items, total, q.page, q.pageSize);
  }

  /** Gợi ý khi gõ: tìm không dấu, tên bắt đầu bằng từ khóa đứng trước. */
  suggest(q: string): Promise<ProductSuggestionDto[]> {
    return this.products.query(
      `SELECT "slug", "name" FROM "products"
        WHERE "active" AND (unaccent("name") ILIKE unaccent($1) OR unaccent("brand") ILIKE unaccent($1))
        ORDER BY (unaccent("name") ILIKE unaccent($2)) DESC, "name" LIMIT 8`,
      [`%${escapeLike(q)}%`, `${escapeLike(q)}%`],
    );
  }

  async getBySlug(slug: string): Promise<ProductDto> {
    const product = await this.products.findOne({ where: { slug, active: true }, relations: { category: true, variants: true } });
    if (!product) throw notFound('PRODUCT_NOT_FOUND', 'Không tìm thấy sản phẩm');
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
      .where('p.active = true AND p.categoryId = :cat AND p.id <> :id', { cat: product.categoryId, id: product.id, species: product.species })
      .orderBy('"rank"', 'ASC')
      .addOrderBy('p.createdAt', 'DESC')
      .addOrderBy('p.id', 'ASC')
      .limit(RELATED_LIMIT)
      .getRawMany<{ id: string }>();
    return this.loadByIds(rows.map((r) => r.id));
  }

  private async loadByIds(ids: string[]): Promise<ProductDto[]> {
    if (!ids.length) return [];
    const found = await this.products.find({ where: { id: In(ids) }, relations: { category: true, variants: true } });
    const byId = new Map(found.map((p) => [p.id, p]));
    return ids.flatMap((id) => (byId.has(id) ? [toProductDto(byId.get(id)!)] : []));
  }
}

const toCategoryDto = (c: Category): CategoryDto => ({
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
    emoji: p.emoji,
    images: p.images,
    sections: p.sections,
    variants,
    minPrice: variants.length ? Math.min(...variants.map((v) => v.price)) : 0,
  };
}
