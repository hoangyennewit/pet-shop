import { BadRequestException } from '@nestjs/common';
import type { DataSource, EntityManager } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { CartRepository } from './cart.repository.js';
import { CartService } from './cart.service.js';
import type { SyncCartDto } from './dto/sync-cart.dto.js';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const VARIANT_ID = '22222222-2222-4222-8222-222222222222';

function createService(sellableIds = [{ id: VARIANT_ID }]) {
  const manager = {} as EntityManager;
  const repository = {
    getOrCreateUserCart: vi.fn().mockResolvedValue('cart-id'),
    findSellableVariantIds: vi.fn().mockResolvedValue(sellableIds),
    replaceItems: vi.fn().mockResolvedValue(undefined),
  };
  const dataSource = {
    transaction: vi.fn((work: (em: EntityManager) => Promise<unknown>) =>
      work(manager),
    ),
  };

  return {
    service: new CartService(
      dataSource as unknown as DataSource,
      repository as unknown as CartRepository,
    ),
    manager,
    repository,
    dataSource,
  };
}

describe('CartService', () => {
  it('stores the signed-in user cart items with their selected state', async () => {
    const { service, manager, repository } = createService();
    const dto: SyncCartDto = {
      items: [{ variantId: VARIANT_ID, quantity: 2, selected: true }],
    };

    await expect(service.syncForUser(USER_ID, dto)).resolves.toEqual({
      itemCount: 1,
    });
    expect(repository.replaceItems).toHaveBeenCalledWith(
      manager,
      'cart-id',
      dto.items,
    );
  });

  it('rejects duplicate variants before replacing the cart', async () => {
    const { service, dataSource, repository } = createService();
    const item = { variantId: VARIANT_ID, quantity: 1, selected: true };

    await expect(
      service.syncForUser(USER_ID, { items: [item, item] }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(dataSource.transaction).not.toHaveBeenCalled();
    expect(repository.replaceItems).not.toHaveBeenCalled();
  });

  it('does not replace the cart when a variant is no longer sellable', async () => {
    const { service, repository } = createService([]);

    await expect(
      service.syncForUser(USER_ID, {
        items: [{ variantId: VARIANT_ID, quantity: 1, selected: true }],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.replaceItems).not.toHaveBeenCalled();
  });
});
