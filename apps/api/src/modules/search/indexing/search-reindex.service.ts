import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ProductIndexerService } from './product-indexer.service.js';

@Injectable()
export class SearchReindexService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SearchReindexService.name);

  constructor(
    private readonly productIndexerService: ProductIndexerService,
  ) {}

  /** View tìm kiếm không tự cập nhật, nên làm mới mỗi lần API khởi động. */
  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.reindexAll();
    } catch (error) {
      this.logger.error(
        'Không làm mới được dữ liệu tìm kiếm. Database cũ cần chạy database/migrations/sync-entities.sql.',
        error,
      );
    }
  }

  async reindexAll(): Promise<void> {
    this.logger.log('Starting full search reindex.');

    await this.productIndexerService.refresh();

    this.logger.log('Full search reindex completed.');
  }
}