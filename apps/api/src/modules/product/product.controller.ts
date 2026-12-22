import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser, Public, type AuthUser } from '../../common/auth.js';
import { ProductService } from './product.service.js';

@Controller('catalog/products')
export class ProductController {
  constructor(private readonly products: ProductService) {}

  @Public()
  @Get()
  findAll(@Query('includeHidden') includeHidden?: string, @CurrentUser() user?: AuthUser) {
    return this.products.findAll(includeHidden === 'true' && (user?.role === 'admin' || user?.role === 'staff'));
  }
}