import { Controller, Get, Inject, Param, Query } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, Public, type AuthUser } from '../../common/auth.js';
import { zod } from '../../common/zod.pipe.js';
import { CatalogService, productQuerySchema, type ProductQuery } from './catalog.service.js';

const slugSchema = z.string().trim().min(1).max(120);

@Public()
@Controller()
export class CatalogController {
  constructor(@Inject(CatalogService) private readonly service: CatalogService) {}

  @Get('categories')
  categories() {
    return this.service.listCategories();
  }

  @Get('search/suggest')
  suggest(@Query('q', zod(z.string().trim().min(1).max(100))) q: string) {
    return this.service.suggest(q);
  }

  @Get('products')
  list(@Query(zod(productQuerySchema)) q: ProductQuery, @CurrentUser() user?: AuthUser) {
    return this.service.list(q, user?.id);
  }

  @Get('catalog/facets')
  facets() {
    return this.service.facets();
  }

  @Get('products/:slug')
  get(@Param('slug', zod(slugSchema)) slug: string) {
    return this.service.getBySlug(slug);
  }

  @Get('products/:slug/related')
  related(@Param('slug', zod(slugSchema)) slug: string) {
    return this.service.related(slug);
  }
}
