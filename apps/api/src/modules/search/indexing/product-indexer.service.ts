import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class ProductIndexerService {
  private readonly logger = new Logger(ProductIndexerService.name);

  constructor(private readonly dataSource: DataSource) {}

  async refresh(): Promise<void> {
    this.logger.log('Refreshing product_search_docs...');

    await this.dataSource.query(`
      REFRESH MATERIALIZED VIEW CONCURRENTLY product_search_docs
    `);

    this.logger.log('Refreshing search_vocabulary...');

    await this.dataSource.query(`
      REFRESH MATERIALIZED VIEW search_vocabulary
    `);

    this.logger.log('Search indexes refreshed successfully.');
  }
}