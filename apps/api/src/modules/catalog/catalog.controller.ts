import { Controller, Get, Inject, Param, Query } from '@nestjs/common';
import { z } from 'zod';
import { Public } from '../../common/auth.js';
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

  @Get('products')
  list(@Query(zod(productQuerySchema)) q: ProductQuery) {
    return this.service.list(q);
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
