import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Đăng nhập Google, mã giảm giá, trạng thái thanh toán, nhắn tin tư vấn, tìm kiếm không dấu. */
export class TeamFeatures1766200000000 implements MigrationInterface {
  name = 'TeamFeatures1766200000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
CREATE EXTENSION IF NOT EXISTS unaccent;

ALTER TABLE "users" ADD COLUMN "googleSub" varchar(255) UNIQUE;

ALTER TABLE "orders"
  ADD COLUMN "discount" int NOT NULL DEFAULT 0 CHECK ("discount" >= 0),
  ADD COLUMN "voucherCode" varchar(50),
  ADD COLUMN "paymentStatus" varchar(20) NOT NULL DEFAULT 'unpaid',
  ADD COLUMN "paymentRef" varchar(100),
  ADD COLUMN "paidAt" timestamptz;
CREATE INDEX "IDX_orders_payment_ref" ON "orders" ("paymentRef");

CREATE TABLE "promotions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "code" varchar(50) NOT NULL UNIQUE,
  "name" varchar(150) NOT NULL,
  "type" varchar(20) NOT NULL CHECK ("type" IN ('percent', 'fixed', 'free_ship')),
  "value" int NOT NULL DEFAULT 0 CHECK ("value" >= 0),
  "maxDiscount" int,
  "minOrderValue" int NOT NULL DEFAULT 0,
  "usageLimit" int,
  "usedCount" int NOT NULL DEFAULT 0,
  "startsAt" timestamptz NOT NULL,
  "endsAt" timestamptz NOT NULL,
  "active" boolean NOT NULL DEFAULT true
);

CREATE TABLE "support_conversations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "customerId" uuid NOT NULL UNIQUE REFERENCES "users" ("id") ON DELETE CASCADE,
  "customerLastReadId" int NOT NULL DEFAULT 0,
  "staffLastReadId" int NOT NULL DEFAULT 0,
  "lastMessageAt" timestamptz NOT NULL DEFAULT now(),
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE "support_messages" (
  "id" serial PRIMARY KEY,
  "conversationId" uuid NOT NULL REFERENCES "support_conversations" ("id") ON DELETE CASCADE,
  "senderId" uuid REFERENCES "users" ("id") ON DELETE SET NULL,
  "fromStaff" boolean NOT NULL,
  "body" varchar(1000) NOT NULL DEFAULT '',
  "image" text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  CHECK ("body" <> '' OR "image" IS NOT NULL)
);
CREATE INDEX "IDX_support_messages_conversation" ON "support_messages" ("conversationId", "id");
`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`
DROP TABLE "support_messages", "support_conversations", "promotions";
ALTER TABLE "orders" DROP COLUMN "discount", DROP COLUMN "voucherCode", DROP COLUMN "paymentStatus", DROP COLUMN "paymentRef", DROP COLUMN "paidAt";
ALTER TABLE "users" DROP COLUMN "googleSub";
`);
  }
}
