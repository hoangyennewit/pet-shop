import { Controller, Get, Inject, Param, Query } from '@nestjs/common';
import { z } from 'zod';

import { Public } from '../../common/auth.js';
import { zod } from '../../common/zod.pipe.js';

import {
  CatalogService,
  productQuerySchema,
  type ProductQuery,
} from './catalog.service.js';

const slugSchema = z.string().trim().min(1).max(120);

@Public()
@Controller()
export class CatalogController {
  constructor(
    @Inject(CatalogService)
    private readonly service: CatalogService,
  ) {}

  // HEAD: Lấy metadata của catalog
  @Get('catalog/metadata')
  getMetadata() {
    return this.service.getMetadata();
  }

  // Incoming: Lấy danh sách danh mục
  @Get('categories')
  categories() {
    return this.service.listCategories();
  }

  // Incoming: Lấy danh sách sản phẩm
  @Get('products')
  list(@Query(zod(productQuerySchema)) q: ProductQuery) {
    return this.service.list(q);
  }

  // Incoming: Lấy chi tiết sản phẩm theo slug
  @Get('products/:slug')
  get(@Param('slug', zod(slugSchema)) slug: string) {
    return this.service.getBySlug(slug);
  }

  // Incoming: Lấy sản phẩm liên quan
  @Get('products/:slug/related')
  related(@Param('slug', zod(slugSchema)) slug: string) {
    return this.service.related(slug);
  }
}