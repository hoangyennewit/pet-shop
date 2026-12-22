import { Body, Controller, Get, Inject, Injectable, Module, Put } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { cartSyncSchema, type CartItemDto, type CartSyncInput } from '@pet-shop/shared';
import { DataSource, In } from 'typeorm';
import { CurrentUser, type AuthUser } from '../../common/auth.js';
import { zod } from '../../common/zod.pipe.js';
import { CartItem, ProductVariant } from '../../database/entities.js';

@Injectable()
export class CartService {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  /** Chỉ trả về những phân loại còn đang bán. */
  get(userId: string): Promise<CartItemDto[]> {
    return this.ds.query(
      `SELECT c."variantId", p."slug" AS "productSlug", c."quantity", c."selected"
         FROM "cart_items" c
         JOIN "product_variants" v ON v."id" = c."variantId"
         JOIN "products" p ON p."id" = v."productId" AND p."active"
        WHERE c."userId" = $1 ORDER BY c."position"`,
      [userId],
    );
  }

  /** Thay toàn bộ giỏ; phân loại không còn tồn tại được bỏ qua. */
  async replace(userId: string, input: CartSyncInput): Promise<CartItemDto[]> {
    const wanted = new Map(input.items.map((i) => [i.variantId, i]));
    await this.ds.transaction(async (m) => {
      // Khóa theo người dùng để hai tab lưu cùng lúc không đụng khóa chính.
      await m.query('SELECT pg_advisory_xact_lock(hashtext($1))', [userId]);
      const found = wanted.size ? await m.find(ProductVariant, { select: { id: true }, where: { id: In([...wanted.keys()]) } }) : [];
      const known = new Set(found.map((v) => v.id));
      await m.delete(CartItem, { userId });
      const rows = [...wanted.values()].filter((i) => known.has(i.variantId)).map((i, position) => ({ userId, ...i, position }));
      if (rows.length) await m.insert(CartItem, rows);
    });
    return this.get(userId);
  }
}

@Controller('cart')
export class CartController {
  constructor(@Inject(CartService) private readonly service: CartService) {}

  @Get()
  async get(@CurrentUser() user: AuthUser) {
    return { items: await this.service.get(user.id) };
  }

  @Put()
  async replace(@CurrentUser() user: AuthUser, @Body(zod(cartSyncSchema)) body: CartSyncInput) {
    return { items: await this.service.replace(user.id, body) };
  }
}

@Module({ controllers: [CartController], providers: [CartService] })
export class CartModule {}
