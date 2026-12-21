import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { SyncCartDto } from './dto/sync-cart.dto.js';
import { CartRepository } from './cart.repository.js';

@Injectable()
export class CartService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly carts: CartRepository,
  ) {}

  async syncForUser(userId: string, dto: SyncCartDto): Promise<{ itemCount: number }> {
    const items = dto.items;
    const variantIds = items.map((item) => item.variantId);
    if (new Set(variantIds).size !== variantIds.length) {
      throw new BadRequestException('Giỏ hàng có sản phẩm bị trùng.');
    }

    return this.dataSource.transaction(async (em) => {
      const cartId = await this.carts.getOrCreateUserCart(em, userId);
      const sellable = await this.carts.findSellableVariantIds(em, variantIds);
      if (sellable.length !== variantIds.length) {
        throw new BadRequestException('Một số sản phẩm không còn bán.');
      }

      await this.carts.replaceItems(em, cartId, items);
      return { itemCount: items.length };
    });
  }
}
