import { Controller, Get, HttpCode, Inject, Injectable, Module, Param, Post } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { ProductDto } from '@pet-shop/shared';
import { DataSource } from 'typeorm';
import { z } from 'zod';
import { CurrentUser, type AuthUser } from '../../common/auth.js';
import { zod } from '../../common/zod.pipe.js';
import { CatalogModule } from '../catalog/catalog.module.js';
import { CatalogService, SOLD_SQL, VISIBLE_CATEGORY_SQL } from '../catalog/catalog.service.js';

const LIMIT = 8;

@Injectable()
export class RecommendationService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    @Inject(CatalogService) private readonly catalog: CatalogService,
  ) {}

  async recordView(userId: string, slug: string): Promise<void> {
    await this.ds.query(`INSERT INTO "product_views" ("userId", "productId") SELECT $1, "id" FROM "products" WHERE "slug" = $2 AND "active"`, [
      userId,
      slug,
    ]);
  }

  /** Ưu tiên danh mục khách đã mua (x5), đã xem (x3), đã tìm (x2); bỏ sản phẩm đã xem. */
  async forUser(userId: string): Promise<ProductDto[]> {
    const rows: { id: string }[] = await this.ds.query(
      `WITH interests AS (
         SELECT x."categoryId", COUNT(*) * 3 AS weight FROM "product_views" v JOIN "products" x ON x."id" = v."productId"
          WHERE v."userId" = $1 AND v."viewedAt" >= now() - interval '90 days' GROUP BY x."categoryId"
         UNION ALL
         SELECT x."categoryId", COUNT(*) * 2 FROM "search_queries" s JOIN "products" x ON x."id" = s."topProductId"
          WHERE s."userId" = $1 AND s."createdAt" >= now() - interval '90 days' GROUP BY x."categoryId"
         UNION ALL
         SELECT x."categoryId", SUM(oi."quantity") * 5 FROM "orders" o
           JOIN "order_items" oi ON oi."orderId" = o."id"
           JOIN "products" x ON x."slug" = oi."productSlug"
          WHERE o."userId" = $1 AND o."status" <> 'cancelled' GROUP BY x."categoryId"
       ), ranked AS (SELECT "categoryId", SUM(weight) AS score FROM interests GROUP BY "categoryId")
       SELECT p."id" FROM "products" p JOIN ranked r ON r."categoryId" = p."categoryId"
        WHERE p."active" AND ${VISIBLE_CATEGORY_SQL}
          AND p."id" NOT IN (SELECT "productId" FROM "product_views" WHERE "userId" = $1)
        ORDER BY r.score DESC, ${SOLD_SQL} DESC, p."createdAt" DESC
        LIMIT $2`,
      [userId, LIMIT],
    );
    return this.catalog.loadByIds(rows.map((r) => r.id));
  }
}

@Controller()
export class RecommendationController {
  constructor(@Inject(RecommendationService) private readonly service: RecommendationService) {}

  @Get('recommendations')
  list(@CurrentUser() user: AuthUser) {
    return this.service.forUser(user.id);
  }

  @Post('product-views/:slug')
  @HttpCode(204)
  async view(@CurrentUser() user: AuthUser, @Param('slug', zod(z.string().trim().min(1).max(120))) slug: string): Promise<void> {
    await this.service.recordView(user.id, slug);
  }
}

@Module({ imports: [CatalogModule], controllers: [RecommendationController], providers: [RecommendationService] })
export class RecommendationModule {}
