import { Controller, Get, Query } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator.js';
import { ProductService } from './product.service.js';

@Controller('products')
export class ProductController {
  constructor(private readonly products: ProductService) {}

  @Public()
  @Get()
  findAll(@Query('includeHidden') includeHidden?: string) {
    return this.products.findAll(includeHidden === 'true');
  }
}
