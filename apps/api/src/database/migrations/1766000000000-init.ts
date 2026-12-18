import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Init1766000000000 implements MigrationInterface {
  name = 'Init1766000000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
CREATE TABLE "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "email" varchar(254) NOT NULL UNIQUE,
  "fullName" varchar(100) NOT NULL,
  "phone" varchar(20),
  "passwordHash" varchar(255) NOT NULL,
  "role" varchar(20) NOT NULL DEFAULT 'customer',
  "emailVerified" boolean NOT NULL DEFAULT false,
  "active" boolean NOT NULL DEFAULT true,
  "failedLogins" integer NOT NULL DEFAULT 0,
  "lockedUntil" timestamptz,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE "refresh_tokens" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" uuid NOT NULL,
  "tokenHash" varchar(64) NOT NULL UNIQUE,
  "familyId" uuid NOT NULL,
  "expiresAt" timestamptz NOT NULL,
  "revokedAt" timestamptz,
  "rotated" boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "IDX_refresh_tokens_user" ON "refresh_tokens" ("userId");
CREATE INDEX "IDX_refresh_tokens_family" ON "refresh_tokens" ("familyId");
CREATE TABLE "otp_codes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" uuid NOT NULL UNIQUE,
  "codeHash" varchar(64) NOT NULL,
  "expiresAt" timestamptz NOT NULL,
  "attempts" integer NOT NULL DEFAULT 0,
  "lastSentAt" timestamptz NOT NULL,
  "windowStartedAt" timestamptz NOT NULL,
  "sentInWindow" integer NOT NULL DEFAULT 1
);
CREATE TABLE "categories" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "slug" varchar(60) NOT NULL UNIQUE,
  "name" varchar(100) NOT NULL,
  "emoji" varchar(16) NOT NULL,
  "description" varchar(300) NOT NULL DEFAULT '',
  "position" integer NOT NULL DEFAULT 0
);
CREATE TABLE "products" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "slug" varchar(120) NOT NULL UNIQUE,
  "name" varchar(200) NOT NULL,
  "brand" varchar(100) NOT NULL,
  "type" varchar(20) NOT NULL,
  "species" varchar(10) NOT NULL,
  "categoryId" uuid NOT NULL REFERENCES "categories" ("id"),
  "emoji" varchar(16) NOT NULL,
  "images" jsonb NOT NULL DEFAULT '[]',
  "sections" jsonb NOT NULL DEFAULT '[]',
  "active" boolean NOT NULL DEFAULT true,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "IDX_products_species" ON "products" ("species");
CREATE INDEX "IDX_products_category" ON "products" ("categoryId");
CREATE TABLE "product_variants" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "productId" uuid NOT NULL REFERENCES "products" ("id") ON DELETE CASCADE,
  "label" varchar(100) NOT NULL,
  "price" integer NOT NULL CHECK ("price" >= 0),
  "oldPrice" integer,
  "stock" integer CHECK ("stock" >= 0),
  "position" integer NOT NULL DEFAULT 0,
  UNIQUE ("productId", "label")
);
CREATE TABLE "orders" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "code" varchar(20) NOT NULL UNIQUE,
  "userId" uuid NOT NULL REFERENCES "users" ("id"),
  "status" varchar(20) NOT NULL,
  "paymentMethod" varchar(20) NOT NULL,
  "note" varchar(500),
  "subtotal" integer NOT NULL,
  "shippingFee" integer NOT NULL,
  "total" integer NOT NULL,
  "recipientName" varchar(100) NOT NULL,
  "recipientPhone" varchar(20) NOT NULL,
  "recipientAddress" varchar(300) NOT NULL,
  "destLat" double precision,
  "destLng" double precision,
  "courierLat" double precision,
  "courierLng" double precision,
  "courierLabel" varchar(200),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "IDX_orders_user" ON "orders" ("userId");
CREATE INDEX "IDX_orders_status" ON "orders" ("status");
CREATE INDEX "IDX_orders_created" ON "orders" ("createdAt");
CREATE TABLE "order_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "orderId" uuid NOT NULL REFERENCES "orders" ("id") ON DELETE CASCADE,
  "variantId" uuid,
  "productSlug" varchar(120) NOT NULL,
  "productName" varchar(200) NOT NULL,
  "emoji" varchar(16) NOT NULL,
  "variantLabel" varchar(100) NOT NULL,
  "quantity" integer NOT NULL CHECK ("quantity" > 0),
  "unitPrice" integer NOT NULL,
  "position" integer NOT NULL DEFAULT 0
);
CREATE INDEX "IDX_order_items_order" ON "order_items" ("orderId");
CREATE TABLE "order_events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "orderId" uuid NOT NULL REFERENCES "orders" ("id") ON DELETE CASCADE,
  "status" varchar(20) NOT NULL,
  "title" varchar(200) NOT NULL,
  "note" varchar(300),
  "lat" double precision,
  "lng" double precision,
  "locationLabel" varchar(200),
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "IDX_order_events_order" ON "order_events" ("orderId");
CREATE TABLE "notifications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" uuid NOT NULL,
  "title" varchar(200) NOT NULL,
  "body" varchar(500) NOT NULL,
  "orderId" uuid,
  "read" boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "IDX_notifications_user_created" ON "notifications" ("userId", "createdAt");
CREATE TABLE "order_counters" (
  "day" varchar(8) PRIMARY KEY,
  "last" integer NOT NULL DEFAULT 0
);
`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`
DROP TABLE "order_counters", "notifications", "order_events", "order_items", "orders",
  "product_variants", "products", "categories", "otp_codes", "refresh_tokens", "users" CASCADE;
`);
  }
}
