import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class ProductIndexerService {
  private readonly logger = new Logger(ProductIndexerService.name);

  constructor(private readonly dataSource: DataSource) {}

  async refresh(): Promise<void> {
    this.logger.log('Đang cập nhật thống kê cho live search views...');

    await this.dataSource.query(`
      ANALYZE products, product_variants, categories, product_pet_types
    `);

    this.logger.log('Đang cập nhật thống kê từ đồng nghĩa...');

    await this.dataSource.query(`
      ANALYZE search_synonyms
    `);

    this.logger.log('Search indexes refreshed successfully.');
  }
}