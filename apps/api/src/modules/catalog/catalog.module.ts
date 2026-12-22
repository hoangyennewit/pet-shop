import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category, OrderItem, Product } from '../../database/entities.js';
import { CategoryAdminController, CategoryAdminService } from './category-admin.js';
import { TermAdminController, TermAdminService } from './term-admin.js';
import { CatalogController } from './catalog.controller.js';
import { CatalogService } from './catalog.service.js';
import { ProductAdminService } from './product-admin.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Category, Product, OrderItem])],
  controllers: [CatalogController, CategoryAdminController, TermAdminController],
  providers: [CatalogService, ProductAdminService, CategoryAdminService, TermAdminService],
  exports: [ProductAdminService, CatalogService],
})
export class CatalogModule {}
