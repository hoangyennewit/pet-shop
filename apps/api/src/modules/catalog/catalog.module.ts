import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category, OrderItem, Product } from '../../database/entities.js';
import { CatalogController } from './catalog.controller.js';
import { CatalogService } from './catalog.service.js';
import { ProductAdminService } from './product-admin.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Category, Product, OrderItem])],
  controllers: [CatalogController],
  providers: [CatalogService, ProductAdminService],
  exports: [ProductAdminService],
})
export class CatalogModule {}
