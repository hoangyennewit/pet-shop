import { Injectable, Logger } from '@nestjs/common';
import { ProductIndexerService } from './product-indexer.service.js';

@Injectable()
export class SearchReindexService {
  private readonly logger = new Logger(SearchReindexService.name);

  constructor(
    private readonly productIndexerService: ProductIndexerService,
  ) {}

  async reindexAll(): Promise<void> {
    this.logger.log('Starting full search reindex.');

    await this.productIndexerService.refresh();

    this.logger.log('Full search reindex completed.');
  }
}