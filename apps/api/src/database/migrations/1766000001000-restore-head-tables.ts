import type { MigrationInterface, QueryRunner } from 'typeorm';

export class RestoreHeadTables1766000001000
  implements MigrationInterface
{
  name = 'RestoreHeadTables1766000001000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE social_provider AS ENUM ('GOOGLE')
    `);

    await queryRunner.query(`
      CREATE TYPE discount_type AS ENUM (
        'PERCENT',
        'FIXED',
        'FREE_SHIP'
      )
    `);

    await queryRunner.query(`
      CREATE TABLE social_accounts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL
          REFERENCES users(id) ON DELETE CASCADE,
        provider social_provider NOT NULL,
        provider_user_id VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (provider, provider_user_id)
      )
    `);

    await queryRunner.query(`
      CREATE INDEX idx_social_accounts_user
      ON social_accounts(user_id)
    `);

    await queryRunner.query(`
      CREATE TABLE promotions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(150) NOT NULL,
        discount_type discount_type NOT NULL,
        discount_value NUMERIC(12, 2) NOT NULL
          CHECK (discount_value > 0),
        max_discount_amount NUMERIC(12, 2),
        min_order_value NUMERIC(12, 2) NOT NULL DEFAULT 0,
        usage_limit INT,
        used_count INT NOT NULL DEFAULT 0,
        start_at TIMESTAMPTZ NOT NULL,
        end_at TIMESTAMPTZ NOT NULL,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE promotions`);
    await queryRunner.query(`DROP TABLE social_accounts`);
    await queryRunner.query(`DROP TYPE discount_type`);
    await queryRunner.query(`DROP TYPE social_provider`);
  }
}