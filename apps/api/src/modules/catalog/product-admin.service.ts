import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository, type EntityManager } from 'typeorm';
import type { AdminProductDto, AdminProductQuery, Paginated, UpdateProductInput, createProductSchema } from '@pet-shop/shared';
import type { z } from 'zod';
import { AppError, badRequest, conflict, notFound } from '../../common/errors.js';
import { escapeLike, paginated } from '../../common/utils/pagination.js';
import { slugify } from '../../common/utils/slug.js';
import { Category, OrderItem, Product, ProductVariant } from '../../database/entities.js';
import { syncCatalogDimensions, syncVariantInventory } from '../../database/catalog-sync.js';
import { toProductDto } from './catalog.service.js';

type CreateParsed = z.infer<typeof createProductSchema>;

function isUniqueViolation(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { driverError?: { code?: string } }).driverError?.code === '23505';
}

@Injectable()
export class ProductAdminService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @InjectRepository(Category) private readonly categories: Repository<Category>,
    @InjectRepository(OrderItem) private readonly orderItems: Repository<OrderItem>,
    @InjectDataSource() private readonly ds: DataSource,
  ) {}

  async list(q: AdminProductQuery): Promise<Paginated<AdminProductDto>> {
    const qb = this.products.createQueryBuilder('p').innerJoin('p.category', 'c');
    if (q.status) qb.andWhere('p.active = :active', { active: q.status === 'active' });
    if (q.species) qb.andWhere('p.species = :species', { species: q.species });
    if (q.type) qb.andWhere('p.type = :type', { type: q.type });
    if (q.category) qb.andWhere('c.slug = :category', { category: q.category });
    if (q.q) qb.andWhere('(p.name ILIKE :q OR p.brand ILIKE :q OR p.slug ILIKE :q)', { q: `%${escapeLike(q.q)}%` });
    const total = await qb.clone().getCount();
    const rows = await qb
      .select('p.id', 'id')
      .orderBy('p.createdAt', 'DESC')
      .addOrderBy('p.id', 'ASC')
      .offset((q.page - 1) * q.pageSize)
      .limit(q.pageSize)
      .getRawMany<{ id: string }>();
    const ids = rows.map((r) => r.id);
    const found = ids.length ? await this.products.find({ where: { id: In(ids) }, relations: { category: true, variants: true } }) : [];
    const byId = new Map(found.map((p) => [p.id, p]));
    const items = ids.flatMap((id) => (byId.has(id) ? [toAdminDto(byId.get(id)!)] : []));
    return paginated(items, total, q.page, q.pageSize);
  }

  async get(id: string): Promise<AdminProductDto> {
    return toAdminDto(await this.require(id));
  }

  async create(input: CreateParsed): Promise<AdminProductDto> {
    await this.requireCategory(input.categoryId);
    try {
      const id = await this.ds.transaction(async (em) => {
        const slug = await this.uniqueSlug(em, input.name);
        const product = await em.getRepository(Product).save(
          em.getRepository(Product).create({
            slug,
            name: input.name,
            brand: input.brand,
            type: input.type,
            species: input.species,
            categoryId: input.categoryId,
            emoji: input.emoji,
            images: input.images,
            sections: input.sections,
            active: input.active,
          }),
        );
        await em.getRepository(ProductVariant).insert(
          input.variants.map((v, position) => ({
            productId: product.id,
            label: v.label,
            price: v.price,
            oldPrice: v.oldPrice ?? null,
            stock: input.type === 'service' ? (v.stock ?? null) : (v.stock ?? 0),
            position,
          })),
        );
        await syncCatalogDimensions(em, product.id);
        const variants = await em.find(ProductVariant, { where: { productId: product.id }, order: { id: 'ASC' } });
        for (const v of variants) await syncVariantInventory(em, v.id);
        return product.id;
      });
      return this.get(id);
    } catch (err) {
      if (isUniqueViolation(err)) throw conflict('PRODUCT_CONFLICT', 'Tên phân loại hoặc đường dẫn sản phẩm bị trùng');
      throw err;
    }
  }

  async update(id: string, input: UpdateProductInput): Promise<AdminProductDto> {
    if (input.categoryId) await this.requireCategory(input.categoryId);
    try {
      await this.ds.transaction(async (em) => {
        const repo = em.getRepository(Product);
        const product = await repo.findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
        if (!product) throw notFound('PRODUCT_NOT_FOUND', 'Không tìm thấy sản phẩm');
        const { variants, ...fields } = input;
        // slug giữ nguyên khi đổi tên để không làm hỏng liên kết đã chia sẻ.
        if (Object.keys(fields).length) await repo.update({ id }, { ...fields });
        if (variants) await this.syncVariants(em, id, input.type ?? product.type, variants);
        if (input.brand !== undefined || input.species !== undefined) await syncCatalogDimensions(em, id);
      });
    } catch (err) {
      if (isUniqueViolation(err)) throw conflict('PRODUCT_CONFLICT', 'Tên phân loại bị trùng');
      throw err;
    }
    return this.get(id);
  }

  /** Chỉ xóa hẳn khi chưa có đơn hàng nào tham chiếu; ngược lại hãy ẩn sản phẩm (active=false). */
  async remove(id: string): Promise<void> {
    const product = await this.require(id);
    const used = await this.orderItems.count({ where: { productSlug: product.slug } });
    if (used > 0) {
      throw new AppError(409, 'PRODUCT_HAS_ORDERS', 'Sản phẩm đã có trong đơn hàng nên không thể xóa, hãy chuyển sang trạng thái ẩn');
    }
    await this.products.delete({ id });
  }

  private async syncVariants(
    em: EntityManager,
    productId: string,
    type: 'product' | 'service',
    input: NonNullable<UpdateProductInput['variants']>,
  ): Promise<void> {
    const repo = em.getRepository(ProductVariant);
    const existing = await repo.find({ where: { productId } });
    const known = new Set(existing.map((v) => v.id));
    for (const v of input) {
      if (v.id && !known.has(v.id)) throw badRequest('VARIANT_NOT_FOUND', 'Phân loại không thuộc sản phẩm này');
    }
    const keep = new Set(input.flatMap((v) => (v.id ? [v.id] : [])));
    const drop = existing.filter((v) => !keep.has(v.id)).map((v) => v.id);
    if (drop.length) {
      // Existing order snapshots must keep their variant links (including reservations).
      const used = await em.getRepository(OrderItem).count({ where: { variantId: In(drop) } });
      if (used) throw conflict('VARIANT_HAS_ORDERS', 'Không thể xóa phân loại đã có đơn hàng');
      await repo.delete({ id: In(drop) });
    }
    for (const [position, v] of input.entries()) {
      const stock = type === 'service' ? (v.stock ?? null) : (v.stock ?? 0);
      if (v.id) {
        await repo.update({ id: v.id }, { label: v.label, price: v.price, oldPrice: v.oldPrice ?? null, stock, position });
      } else {
        await repo.insert({ productId, label: v.label, price: v.price, oldPrice: v.oldPrice ?? null, stock, position });
      }
    }
    const variants = await repo.find({ where: { productId }, order: { id: 'ASC' } });
    for (const v of variants) await syncVariantInventory(em, v.id);
  }

  private async uniqueSlug(em: EntityManager, name: string): Promise<string> {
    const base = slugify(name, 100);
    const repo = em.getRepository(Product);
    for (let i = 0; i < 50; i++) {
      const slug = i === 0 ? base : `${base}-${i + 1}`;
      if (!(await repo.exists({ where: { slug } }))) return slug;
    }
    return `${base}-${Date.now().toString(36)}`;
  }

  private async requireCategory(id: string): Promise<void> {
    if (!(await this.categories.exists({ where: { id } }))) throw badRequest('CATEGORY_NOT_FOUND', 'Danh mục không tồn tại');
  }

  private async require(id: string): Promise<Product> {
    const product = await this.products.findOne({ where: { id }, relations: { category: true, variants: true } });
    if (!product) throw notFound('PRODUCT_NOT_FOUND', 'Không tìm thấy sản phẩm');
    return product;
  }
}

export function toAdminDto(p: Product): AdminProductDto {
  const tracked = p.variants.filter((v) => v.stock !== null);
  return {
    ...toProductDto(p),
    active: p.active,
    createdAt: p.createdAt.toISOString(),
    totalStock: tracked.length ? tracked.reduce((s, v) => s + (v.stock ?? 0), 0) : null,
  };
}