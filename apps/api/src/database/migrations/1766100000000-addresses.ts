import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Addresses1766100000000 implements MigrationInterface {
  name = 'Addresses1766100000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
CREATE TABLE "addresses" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" uuid NOT NULL REFERENCES "users" ("id") ON DELETE CASCADE,
  "label" varchar(30) NOT NULL DEFAULT 'Nhà',
  "name" varchar(100) NOT NULL,
  "phone" varchar(20) NOT NULL,
  "address" varchar(300) NOT NULL,
  "lat" double precision,
  "lng" double precision,
  "isDefault" boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "IDX_addresses_user" ON "addresses" ("userId");
-- Mỗi người dùng chỉ có tối đa một địa chỉ mặc định.
CREATE UNIQUE INDEX "UQ_addresses_default" ON "addresses" ("userId") WHERE "isDefault";
`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE "addresses"`);
  }
}
