import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SearchController } from './search.controller.js';
import { SearchAdminController } from './search-admin.controller.js';
import { SearchService } from './search.service.js';
import { PostgresSearchEngine } from './engines/postgres-search.engine.js';
import { ProductSearchDocumentEntity } from './entities/product-search-document.entity.js';
import { ProductIndexerService } from './indexing/product-indexer.service.js';
import { SearchIndexListener } from './indexing/search-index.listener.js';
import { SearchReindexService } from './indexing/search-reindex.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ProductSearchDocumentEntity,
    ]),
  ],
  controllers: [
    SearchController,
    SearchAdminController,
  ],
  providers: [
    SearchService,
    PostgresSearchEngine,
    ProductIndexerService,
    SearchIndexListener,
    SearchReindexService,
  ],
  exports: [
    SearchService,
    ProductIndexerService,
    SearchReindexService,
  ],
})
export class SearchModule {}