import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Giỏ hàng theo tài khoản, phí theo khu vực, gợi ý, tìm kiếm, thuộc tính sản phẩm, danh mục cha, nhật ký kho. */
export class TeamFeatures21766300000000 implements MigrationInterface {
  name = 'TeamFeatures21766300000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
CREATE EXTENSION IF NOT EXISTS pg_trgm;

ALTER TABLE "categories"
  ADD COLUMN "parentId" uuid REFERENCES "categories" ("id") ON DELETE SET NULL,
  ADD COLUMN "active" boolean NOT NULL DEFAULT true;
ALTER TABLE "products" ADD COLUMN "ageStage" varchar(60), ADD COLUMN "usageNeed" varchar(60);
ALTER TABLE "orders" ADD COLUMN "shippingZone" varchar(30), ADD COLUMN "carrier" varchar(20) NOT NULL DEFAULT 'standard';

CREATE TABLE "cart_items" (
  "userId" uuid NOT NULL REFERENCES "users" ("id") ON DELETE CASCADE,
  "variantId" uuid NOT NULL REFERENCES "product_variants" ("id") ON DELETE CASCADE,
  "quantity" int NOT NULL CONSTRAINT "cart_items_quantity_check" CHECK ("quantity" BETWEEN 1 AND 99),
  "selected" boolean NOT NULL DEFAULT true,
  "position" int NOT NULL DEFAULT 0,
  CONSTRAINT "cart_items_pkey" PRIMARY KEY ("userId", "variantId")
);
CREATE TABLE "product_views" (
  "id" serial PRIMARY KEY,
  "userId" uuid NOT NULL REFERENCES "users" ("id") ON DELETE CASCADE,
  "productId" uuid NOT NULL REFERENCES "products" ("id") ON DELETE CASCADE,
  "viewedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "IDX_product_views_user" ON "product_views" ("userId", "viewedAt");
CREATE TABLE "search_queries" (
  "id" serial PRIMARY KEY,
  "userId" uuid REFERENCES "users" ("id") ON DELETE CASCADE,
  "query" varchar(100) NOT NULL,
  "resultCount" int NOT NULL,
  "topProductId" uuid REFERENCES "products" ("id") ON DELETE SET NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "IDX_search_queries_user" ON "search_queries" ("userId", "createdAt");
CREATE TABLE "search_synonyms" (
  "term" varchar(60) CONSTRAINT "search_synonyms_pkey" PRIMARY KEY,
  "synonym" varchar(60) NOT NULL
);
INSERT INTO "search_synonyms" ("term", "synonym") VALUES
  ('dog food', 'hạt'), ('cat litter', 'cát vệ sinh'), ('toy', 'bóng'), ('ba lo', 'balo'), ('shampoo', 'sữa tắm');
CREATE TABLE "catalog_terms" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "kind" varchar(20) NOT NULL,
  "name" varchar(60) NOT NULL,
  CONSTRAINT "catalog_terms_kind_name_key" UNIQUE ("kind", "name")
);
INSERT INTO "catalog_terms" ("kind", "name") VALUES
  ('ageStage', 'Nhỏ (dưới 1 tuổi)'), ('ageStage', 'Trưởng thành'),
  ('usageNeed', 'Dinh dưỡng'), ('usageNeed', 'Vệ sinh'), ('usageNeed', 'Đồ chơi'), ('usageNeed', 'Phụ kiện');
CREATE TABLE "inventory_logs" (
  "id" serial PRIMARY KEY,
  "variantId" uuid NOT NULL,
  "actorId" uuid,
  "orderId" uuid,
  "change" int NOT NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "IDX_inventory_logs_variant" ON "inventory_logs" ("variantId", "createdAt");
`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`
DROP TABLE "inventory_logs", "catalog_terms", "search_synonyms", "search_queries", "product_views", "cart_items";
ALTER TABLE "orders" DROP COLUMN "shippingZone", DROP COLUMN "carrier";
ALTER TABLE "products" DROP COLUMN "ageStage", DROP COLUMN "usageNeed";
ALTER TABLE "categories" DROP COLUMN "parentId", DROP COLUMN "active";
`);
  }
}
