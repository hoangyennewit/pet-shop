import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { SEARCH_EVENTS } from '../search.constants.js';
import { ProductIndexerService } from './product-indexer.service.js';

@Injectable()
export class SearchIndexListener {
  private readonly logger = new Logger(SearchIndexListener.name);

  constructor(
    private readonly productIndexerService: ProductIndexerService,
  ) {}

  @OnEvent(SEARCH_EVENTS.PRODUCT_CREATED, { async: true })
  async handleProductCreated(): Promise<void> {
    await this.refreshIndex();
  }

  @OnEvent(SEARCH_EVENTS.PRODUCT_UPDATED, { async: true })
  async handleProductUpdated(): Promise<void> {
    await this.refreshIndex();
  }

  @OnEvent(SEARCH_EVENTS.PRODUCT_DELETED, { async: true })
  async handleProductDeleted(): Promise<void> {
    await this.refreshIndex();
  }

  @OnEvent(SEARCH_EVENTS.PRODUCT_VARIANT_CHANGED, { async: true })
  async handleProductVariantChanged(): Promise<void> {
    await this.refreshIndex();
  }

  @OnEvent(SEARCH_EVENTS.PRODUCT_INVENTORY_CHANGED, { async: true })
  async handleProductInventoryChanged(): Promise<void> {
    await this.refreshIndex();
  }

  @OnEvent(SEARCH_EVENTS.PRODUCT_CATEGORY_CHANGED, { async: true })
  async handleProductCategoryChanged(): Promise<void> {
    await this.refreshIndex();
  }

  private async refreshIndex(): Promise<void> {
    try {
      await this.productIndexerService.refresh();
    } catch (error) {
      this.logger.error('Failed to refresh search index.', error);
    }
  }
}