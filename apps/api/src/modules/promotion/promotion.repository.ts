import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

export interface PromotionRow {
  id: string;
  code: string;
  title: string;
  description: string;
  type: 'PERCENT' | 'FIXED' | 'FREE_SHIP';
  value: number;
  maxDiscount: number | null;
  minOrderValue: number;
  expiresAt: Date;
}

@Injectable()
export class PromotionRepository {
  constructor(private readonly dataSource: DataSource) {}

  findActive(): Promise<PromotionRow[]> {
    return this.dataSource.manager.query<PromotionRow[]>(
      `SELECT id::text AS id, code, name AS title, name AS description,
              discount_type AS type, discount_value::float8 AS value,
              max_discount_amount::float8 AS "maxDiscount",
              min_order_value::float8 AS "minOrderValue", end_at AS "expiresAt"
         FROM promotions
        WHERE is_active = TRUE AND NOW() BETWEEN start_at AND end_at
          AND (usage_limit IS NULL OR used_count < usage_limit)
        ORDER BY end_at, code`,
    );
  }
}
