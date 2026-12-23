import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { z } from 'zod';

import {
  PRODUCT_TYPES,
  SPECIES,
  pageQuerySchema,
  type CategoryDto,
  type Paginated,
  type ProductDto,
} from '@pet-shop/shared';

import { notFound } from '../../common/errors.js';
import {
  escapeLike,
  paginated,
} from '../../common/utils/pagination.js';
import { Category, Product } from '../../database/entities.js';
import {
  getAgeStageLabel,
  getUsageNeedLabel,
} from '../product/product-taxonomy.js';

import {
  CatalogRepository,
  type ProductFacetsRow,
} from './catalog.repository.js';

export const productQuerySchema = pageQuerySchema.extend({
  species: z.enum(SPECIES).optional(),
  category: z.string().trim().min(1).max(60).optional(),
  type: z.enum(PRODUCT_TYPES).optional(),
  q: z.string().trim().min(1).max(100).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
});

export type ProductQuery = z.infer<typeof productQuerySchema>;

const MIN_PRICE_SQL =
  '(SELECT MIN(v."price") FROM "product_variants" v WHERE v."productId" = p."id")';

const RELATED_LIMIT = 8;

@Injectable()
export class CatalogService {
  constructor(
    @Inject(CatalogRepository)
    private readonly catalog: CatalogRepository,

    @InjectRepository(Category)
    private readonly categories: Repository<Category>,

    @InjectRepository(Product)
    private readonly products: Repository<Product>,
  ) {}

  // ───────────────── Metadata ─────────────────

  async getMetadata() {
    const [categories, brands, petTypes, ageStages, usageNeeds] =
      await Promise.all([
        this.catalog.findCategories(),
        this.catalog.findBrands(),
        this.catalog.findPetTypes(),
        this.catalog.findAgeStages(),
        this.catalog.findUsageNeeds(),
      ]);

    return {
      categories: categories.map((item) => ({
        ...item,
        icon: item.parentId ? '🐾' : '📦',
        iconBg: item.parentId
          ? 'bg-orange-100 text-orange-600'
          : 'bg-amber-100 text-amber-600',
      })),
      brands,
      petTypes,
      ageStages,
      usageNeeds,
    };
  }

  // ───────────────── Danh mục ─────────────────

  async listCategories(): Promise<CategoryDto[]> {
    const rows = await this.categories.find({
      order: {
        position: 'ASC',
        name: 'ASC',
      },
    });

    return rows.map(toCategoryDto);
  }

  // ───────────────── Danh sách sản phẩm ─────────────────

  async list(q: ProductQuery): Promise<Paginated<ProductDto>> {
    const qb = this.products
      .createQueryBuilder('p')
      .innerJoin('p.category', 'c')
      .where('p.active = true');

    if (q.species) {
      qb.andWhere('p.species = :species', {
        species: q.species,
      });
    }

    if (q.type) {
      qb.andWhere('p.type = :type', {
        type: q.type,
      });
    }

    if (q.category) {
      qb.andWhere('c.slug = :category', {
        category: q.category,
      });
    }

    if (q.q) {
      qb.andWhere(
        '(p.name ILIKE :q OR p.brand ILIKE :q)',
        { q: `%${escapeLike(q.q)}%` },
      );
    }

    const total = await qb.clone().getCount();

    // Bước 1: Lấy ID đã sắp xếp và phân trang.
    qb.select('p.id', 'id')
      .addSelect(MIN_PRICE_SQL, 'minPrice');

    if (q.sort === 'price_asc') {
      qb.orderBy('"minPrice"', 'ASC');
    } else if (q.sort === 'price_desc') {
      qb.orderBy('"minPrice"', 'DESC');
    } else {
      qb.orderBy('p.createdAt', 'DESC');
    }

    qb.addOrderBy('p.id', 'ASC')
      .offset((q.page - 1) * q.pageSize)
      .limit(q.pageSize);

    const rows = await qb.getRawMany<{ id: string }>();

    // Bước 2: Nạp đầy đủ quan hệ của sản phẩm.
    const items = await this.loadByIds(
      rows.map((row) => row.id),
    );

    return paginated(
      items,
      total,
      q.page,
      q.pageSize,
    );
  }

  // ───────────────── Chi tiết sản phẩm ─────────────────

  async getBySlug(slug: string): Promise<ProductDto> {
    const product = await this.products.findOne({
      where: {
        slug,
        active: true,
      },
      relations: {
        category: true,
        variants: true,
      },
    });

    if (!product) {
      throw notFound(
        'PRODUCT_NOT_FOUND',
        'Không tìm thấy sản phẩm',
      );
    }

    const [facets] = await this.catalog.findProductFacets([product.id]);
    return toProductDto(product, facets);
  }

  // ───────────────── Sản phẩm liên quan ─────────────────

  /** Cùng danh mục, ưu tiên cùng loài, tối đa 8 sản phẩm. */
  async related(slug: string): Promise<ProductDto[]> {
    const product = await this.products.findOne({
      where: {
        slug,
        active: true,
      },
    });

    if (!product) {
      throw notFound(
        'PRODUCT_NOT_FOUND',
        'Không tìm thấy sản phẩm',
      );
    }

    const rows = await this.products
      .createQueryBuilder('p')
      .select('p.id', 'id')
      .addSelect(
        'CASE WHEN p.species = :species THEN 0 ELSE 1 END',
        'rank',
      )
      .where(
        'p.active = true AND p.categoryId = :cat AND p.id <> :id',
        {
          cat: product.categoryId,
          id: product.id,
          species: product.species,
        },
      )
      .orderBy('"rank"', 'ASC')
      .addOrderBy('p.createdAt', 'DESC')
      .addOrderBy('p.id', 'ASC')
      .limit(RELATED_LIMIT)
      .getRawMany<{ id: string }>();

    return this.loadByIds(
      rows.map((row) => row.id),
    );
  }

  // ───────────────── Hàm nội bộ ─────────────────

  private async loadByIds(ids: string[]): Promise<ProductDto[]> {
    if (!ids.length) return [];

    const found = await this.products.find({
      where: {
        id: In(ids),
        active: true,
      },
      relations: {
        category: true,
        variants: true,
      },
    });
    const facetsById = new Map(
      (await this.catalog.findProductFacets(ids)).map((facets) => [
        facets.id,
        facets,
      ]),
    );

    const byId = new Map(
      found.map((product) => [product.id, product]),
    );

    // Bảo toàn thứ tự đã sắp xếp từ truy vấn ban đầu.
    return ids.flatMap((id) => {
      const product = byId.get(id);
      const facets = facetsById.get(id);
      return product ? [toProductDto(product, facets)] : [];
    });
  }
}

// ───────────────── Mappers ─────────────────

const toCategoryDto = (category: Category): CategoryDto => ({
  id: category.id,
  slug: category.slug,
  name: category.name,
  emoji: category.emoji,
  description: category.description,
  parentId: category.parentId,
  active: category.active,
});

export function toProductDto(
  product: Product,
  facets?: ProductFacetsRow,
): ProductDto {
  const variants = [...product.variants]
    .sort(
      (a, b) =>
        a.position - b.position ||
        a.price - b.price,
    )
    .map((variant) => ({
      id: variant.id,
      label: variant.label,
      price: variant.price,
      oldPrice: variant.oldPrice,
      stock: variant.stock,
    }));

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    type: product.type,
    species: product.species,
    category: toCategoryDto(product.category),
    ageStage: facets ? getAgeStageLabel(facets.ageStageSlugs) : null,
    usageNeed: facets
      ? getUsageNeedLabel(facets.usageNeedGroups, facets.categorySlug)
      : null,
    emoji: product.emoji,
    images: product.images,
    sections: product.sections,
    variants,
    minPrice: variants.length
      ? Math.min(...variants.map((variant) => variant.price))
      : 0,
  };
}