import { Injectable } from '@nestjs/common';
import { PromotionRepository } from './promotion.repository.js';

@Injectable()
export class PromotionService {
  constructor(private readonly promotions: PromotionRepository) {}

  async findActive() {
    const rows = await this.promotions.findActive();
    return rows.map((row) => ({
      ...row,
      expiresAt: row.expiresAt.toISOString(),
      ...(row.maxDiscount === null ? { maxDiscount: undefined } : {}),
    }));
  }
}
