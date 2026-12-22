import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Fresh development database only; do not apply to an existing schema. */
export class MergedBaseline1766000010000 implements MigrationInterface {
  readonly name = 'MergedBaseline1766000010000';
  async up(q: QueryRunner): Promise<void> {
    await q.query(`
-- CLEAN DATABASE ONLY: merged baseline; execute via TypeORM migration, not Docker initdb.
-- ============================================================================
-- 1. EXTENSIONS & HELPER FUNCTIONS
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto"; -- Dùng cho gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "unaccent"; -- Hỗ trợ tìm kiếm tiếng Việt không dấu

-- Trigger tự động cập nhật cột updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 2. ENUM TYPES
-- ============================================================================
CREATE TYPE user_role AS ENUM ('CUSTOMER', 'STAFF', 'ADMIN');
CREATE TYPE social_provider AS ENUM ('GOOGLE');
CREATE TYPE verification_token_type AS ENUM ('EMAIL_VERIFY', 'PASSWORD_RESET');
CREATE TYPE product_status AS ENUM ('DRAFT', 'ACTIVE', 'HIDDEN');
CREATE TYPE inventory_log_type AS ENUM ('IMPORT', 'RESERVE', 'RELEASE', 'DEDUCT', 'RETURN', 'ADJUST');
CREATE TYPE discount_type AS ENUM ('PERCENT', 'FIXED', 'FREE_SHIP');
CREATE TYPE order_status AS ENUM ('PENDING', 'CONFIRMED', 'PACKING', 'SHIPPING', 'DELIVERED', 'CANCELLED', 'REFUNDED');
CREATE TYPE payment_method AS ENUM ('COD', 'VNPAY', 'MOMO', 'BANK_TRANSFER', 'ZALOPAY');
CREATE TYPE payment_status AS ENUM ('PENDING', 'PAID', 'FAILED', 'REFUNDED');
CREATE TYPE notification_type AS ENUM ('ORDER_UPDATE', 'PROMOTION', 'PET_CARE_REMINDER');

-- ============================================================================
-- 3. MODULE: AUTH & USER (Tài khoản, Địa chỉ, Hồ sơ thú cưng)
-- ============================================================================
CREATE TABLE users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email varchar(254) NOT NULL UNIQUE,
    "fullName" varchar(150) NOT NULL,
    phone varchar(20) UNIQUE,
    "passwordHash" varchar(255),
    "avatarUrl" text,
    role varchar(20) NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','staff','admin')),
    "emailVerified" boolean NOT NULL DEFAULT false,
    "emailVerifiedAt" timestamptz,
    active boolean NOT NULL DEFAULT true,
    "failedLogins" int NOT NULL DEFAULT 0 CHECK ("failedLogins" >= 0),
    "lockedUntil" timestamptz,
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
);

-- Email không phân biệt hoa thường (ứng dụng cũng đã chuẩn hóa chữ thường)
CREATE UNIQUE INDEX uq_users_email_lower ON users (lower(email));

-- Phiên đăng nhập = refresh token (chỉ lưu bản băm)
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    refresh_token_hash VARCHAR(255) NOT NULL,
    family_id UUID NOT NULL DEFAULT gen_random_uuid(), -- mỗi lần đăng nhập mới = một "họ" token mới; xoay vòng giữ nguyên family_id
    revoked_at TIMESTAMPTZ,                            -- đã thu hồi (đăng xuất, xoay vòng, nghi bị đánh cắp)
    replaced_by_id UUID REFERENCES user_sessions(id) ON DELETE SET NULL, -- token mới thay thế khi xoay vòng
    user_agent TEXT,
    ip_address VARCHAR(45),
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Đăng nhập bằng Google (và các nhà cung cấp khác sau này)
CREATE TABLE social_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider social_provider NOT NULL,
    provider_user_id VARCHAR(255) NOT NULL, -- "sub" của Google, cố định cho mỗi tài khoản Google
    email VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (provider, provider_user_id)
);

-- Token xác thực email / đặt lại mật khẩu (chỉ lưu bản băm, dùng một lần)
CREATE TABLE verification_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type verification_token_type NOT NULL,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE user_addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_name VARCHAR(150) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    province VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    ward VARCHAR(100) NOT NULL,
    street TEXT NOT NULL,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 4. MODULE: CATALOG (Danh mục, Thương hiệu & 3 Chiều tìm kiếm cốt lõi)
-- ============================================================================
CREATE TABLE categories (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug varchar(180) NOT NULL UNIQUE,
    name varchar(150) NOT NULL,
    emoji varchar(16) NOT NULL DEFAULT '🐾',
    description varchar(300) NOT NULL DEFAULT '',
    position int NOT NULL DEFAULT 0,
    parent_id uuid REFERENCES categories(id) ON DELETE SET NULL,
    icon_url text,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE brands (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(180) UNIQUE NOT NULL,
    origin VARCHAR(100),
    logo_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tiêu chí 1: Loại thú cưng (Chó, Mèo, Chim, Cá, Thú nhỏ...)
CREATE TABLE pet_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(120) UNIQUE NOT NULL,
    icon_url TEXT,
    sort_order INT NOT NULL DEFAULT 0
);

-- Tiêu chí 2: Độ tuổi (Sơ sinh, Trưởng thành, Lớn tuổi, Mọi lứa tuổi...)
CREATE TABLE age_stages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(120) UNIQUE NOT NULL,
    min_months INT,
    max_months INT,
    sort_order INT NOT NULL DEFAULT 0
);

-- Tiêu chí 3: Nhu cầu sử dụng (Tiêu búi lông, Dưỡng lông, Tiêu hóa, Huấn luyện...)
CREATE TABLE usage_needs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(180) UNIQUE NOT NULL,
    need_group VARCHAR(100), -- VD: 'Dinh dưỡng', 'Vệ sinh', 'Vui chơi & Huấn luyện'
    description TEXT
);

-- Hồ sơ thú cưng của khách hàng (Liên kết với pet_types)
CREATE TABLE pet_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    pet_type_id UUID NOT NULL REFERENCES pet_types(id) ON DELETE RESTRICT,
    name VARCHAR(100) NOT NULL,
    breed VARCHAR(100),
    birth_date DATE,
    weight_kg NUMERIC(5, 2) CHECK (weight_kg > 0),
    neutered BOOLEAN NOT NULL DEFAULT FALSE,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE products (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug varchar(280) NOT NULL UNIQUE,
    name varchar(255) NOT NULL,
    brand varchar(150) NOT NULL DEFAULT '',
    type varchar(20) NOT NULL CHECK (type IN ('product','service')),
    species varchar(10) NOT NULL,
    "categoryId" uuid NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    brand_id uuid REFERENCES brands(id) ON DELETE SET NULL,
    emoji varchar(16) NOT NULL DEFAULT '🐾',
    images jsonb NOT NULL DEFAULT '[]'::jsonb,
    sections jsonb NOT NULL DEFAULT '[]'::jsonb,
    summary text,
    description text,
    specifications jsonb NOT NULL DEFAULT '{}'::jsonb,
    avg_rating numeric(2,1) NOT NULL DEFAULT 0 CHECK (avg_rating BETWEEN 0 AND 5),
    review_count int NOT NULL DEFAULT 0 CHECK (review_count >= 0),
    "soldCount" int NOT NULL DEFAULT 0 CHECK ("soldCount" >= 0),
    active boolean NOT NULL DEFAULT true,
    status product_status NOT NULL DEFAULT 'ACTIVE',
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- Các bảng trung gian N-N phục vụ Faceted Search
CREATE TABLE product_pet_types (
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    pet_type_id UUID NOT NULL REFERENCES pet_types(id) ON DELETE CASCADE,
    PRIMARY KEY (product_id, pet_type_id)
);

CREATE TABLE product_age_stages (
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    age_stage_id UUID NOT NULL REFERENCES age_stages(id) ON DELETE CASCADE,
    PRIMARY KEY (product_id, age_stage_id)
);

CREATE TABLE product_usage_needs (
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    usage_need_id UUID NOT NULL REFERENCES usage_needs(id) ON DELETE CASCADE,
    PRIMARY KEY (product_id, usage_need_id)
);

-- Biến thể bán hàng thực tế (SKU)
CREATE TABLE product_variants (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "productId" uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    sku varchar(100) NOT NULL UNIQUE DEFAULT ('PJ-' || gen_random_uuid()::text),
    label varchar(150) NOT NULL,
    attributes jsonb NOT NULL DEFAULT '{}'::jsonb,
    price int NOT NULL CHECK (price >= 0),
    "oldPrice" int CHECK ("oldPrice" >= 0),
    stock int CHECK (stock >= 0),
    weight_gram int NOT NULL DEFAULT 0 CHECK (weight_gram >= 0),
    position int NOT NULL DEFAULT 0,
    active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE ("productId", label)
);

CREATE TABLE product_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL,
    url TEXT NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE
);

-- ============================================================================
-- 5. MODULE: INVENTORY (Quản lý tồn kho & Lịch sử xuất nhập)
-- ============================================================================
CREATE TABLE inventories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    variant_id UUID UNIQUE NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
    quantity_on_hand INT NOT NULL DEFAULT 0 CHECK (quantity_on_hand >= 0),
    quantity_reserved INT NOT NULL DEFAULT 0 CHECK (quantity_reserved >= 0),
    reorder_level INT NOT NULL DEFAULT 10,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_reserved_le_on_hand CHECK (quantity_reserved <= quantity_on_hand)
);

CREATE TABLE inventory_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    type inventory_log_type NOT NULL,
    quantity_change INT NOT NULL, -- Dương: nhập/nhả giữ; Âm: xuất/giữ hàng
    reference_id UUID,            -- ID đơn hàng hoặc phiếu nhập kho
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 6. MODULE: CART, PROMOTION, ORDER & PAYMENT
-- ============================================================================
CREATE TABLE carts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    session_id VARCHAR(255) UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_cart_owner CHECK (user_id IS NOT NULL OR session_id IS NOT NULL)
);

CREATE TABLE cart_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cart_id UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
    variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
    quantity INT NOT NULL CHECK (quantity > 0),
    selected BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (cart_id, variant_id)
);

CREATE TABLE promotions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    discount_type discount_type NOT NULL,
    discount_value NUMERIC(12, 2) NOT NULL CHECK (discount_value > 0),
    max_discount_amount NUMERIC(12, 2),
    min_order_value NUMERIC(12, 2) NOT NULL DEFAULT 0,
    usage_limit INT,
    used_count INT NOT NULL DEFAULT 0,
    start_at TIMESTAMPTZ NOT NULL,
    end_at TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE orders (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code varchar(30) NOT NULL UNIQUE,
    "userId" uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    "promotionId" uuid REFERENCES promotions(id) ON DELETE SET NULL,
    status varchar(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','processing','shipping','delivered','cancelled','refunded')),
    "paymentMethod" varchar(20) NOT NULL CHECK ("paymentMethod" IN ('cod','bank_transfer','vnpay','momo','zalopay')),
    note varchar(500),
    "cancelReason" varchar(500),
    subtotal int NOT NULL CHECK (subtotal >= 0),
    "shippingFee" int NOT NULL DEFAULT 0 CHECK ("shippingFee" >= 0),
    "discountAmount" int NOT NULL DEFAULT 0 CHECK ("discountAmount" >= 0),
    total int NOT NULL CHECK (total >= 0),
    "recipientName" varchar(150) NOT NULL,
    "recipientPhone" varchar(20) NOT NULL,
    "recipientAddress" varchar(300) NOT NULL,
    "destLat" double precision,
    "destLng" double precision,
    "courierLat" double precision,
    "courierLng" double precision,
    "courierLabel" varchar(200),
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now(),
    CHECK (total::bigint = subtotal::bigint + "shippingFee" - "discountAmount")
);

CREATE TABLE order_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "orderId" uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    "variantId" uuid REFERENCES product_variants(id) ON DELETE RESTRICT,
    "productSlug" varchar(280) NOT NULL,
    "productName" varchar(255) NOT NULL,
    emoji varchar(16) NOT NULL DEFAULT '🐾',
    "variantLabel" varchar(150) NOT NULL,
    sku varchar(100),
    "thumbnailUrl" text,
    quantity int NOT NULL CHECK (quantity > 0),
    "unitPrice" int NOT NULL CHECK ("unitPrice" >= 0),
    "reservedQuantity" int NOT NULL DEFAULT 0 CHECK ("reservedQuantity" BETWEEN 0 AND quantity),
    position int NOT NULL DEFAULT 0
);

CREATE TABLE order_status_histories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    changed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    from_status order_status,
    to_status order_status NOT NULL,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    method payment_method NOT NULL,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
    status payment_status NOT NULL DEFAULT 'PENDING',
    transaction_id VARCHAR(255),
    raw_response JSONB,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 7. MODULE: REVIEW & NOTIFICATION
-- ============================================================================
CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    order_item_id UUID UNIQUE NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
    rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    media_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
    pet_info_snapshot VARCHAR(255),
    admin_reply TEXT,
    is_visible BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notifications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type notification_type NOT NULL DEFAULT 'ORDER_UPDATE',
    title varchar(255) NOT NULL,
    body text NOT NULL,
    "orderId" uuid REFERENCES orders(id) ON DELETE SET NULL,
    reference_url text,
    read boolean NOT NULL DEFAULT false,
    "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE addresses (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    label varchar(30) NOT NULL DEFAULT 'Nhà',
    name varchar(100) NOT NULL,
    phone varchar(20) NOT NULL,
    address varchar(300) NOT NULL,
    province varchar(100) NOT NULL DEFAULT '',
    district varchar(100) NOT NULL DEFAULT '',
    ward varchar(100) NOT NULL DEFAULT '',
    street text NOT NULL DEFAULT '',
    lat double precision,
    lng double precision,
    "isDefault" boolean NOT NULL DEFAULT false,
    "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE refresh_tokens (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    "tokenHash" varchar(64) NOT NULL UNIQUE,
    "familyId" uuid NOT NULL,
    "expiresAt" timestamptz NOT NULL,
    "revokedAt" timestamptz,
    rotated boolean NOT NULL DEFAULT false,
    "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE otp_codes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    "codeHash" varchar(64) NOT NULL,
    "expiresAt" timestamptz NOT NULL,
    attempts int NOT NULL DEFAULT 0,
    "lastSentAt" timestamptz NOT NULL,
    "windowStartedAt" timestamptz NOT NULL,
    "sentInWindow" int NOT NULL DEFAULT 1
);

CREATE TABLE order_events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "orderId" uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    status varchar(20) NOT NULL CHECK (status IN ('pending','confirmed','processing','shipping','delivered','cancelled','refunded')),
    "fromStatus" varchar(20) CHECK ("fromStatus" IN ('pending','confirmed','processing','shipping','delivered','cancelled','refunded')),
    "changedBy" uuid REFERENCES users(id) ON DELETE SET NULL,
    "isStatusTransition" boolean NOT NULL DEFAULT true,
    title varchar(200) NOT NULL,
    note varchar(500),
    lat double precision,
    lng double precision,
    "locationLabel" varchar(200),
    "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE order_counters (
    day varchar(8) PRIMARY KEY,
    last int NOT NULL DEFAULT 0 CHECK (last >= 0)
);

-- ============================================================================
-- 8. INDEXES (Tối ưu tìm kiếm & lọc đa chiều)
-- ============================================================================
-- Auth: tra cứu refresh token theo bản băm, tra phiên theo user / họ token
CREATE UNIQUE INDEX uq_user_sessions_token_hash ON user_sessions(refresh_token_hash);
CREATE INDEX idx_user_sessions_user ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_family ON user_sessions(family_id);
CREATE INDEX idx_social_accounts_user ON social_accounts(user_id);
CREATE INDEX idx_verification_tokens_user ON verification_tokens(user_id, type);

CREATE INDEX idx_products_category ON products("categoryId") WHERE active;
CREATE INDEX idx_products_brand ON products(brand_id) WHERE active;
CREATE INDEX idx_products_sold_rating ON products("soldCount" DESC, avg_rating DESC) WHERE active;

-- Index đảo ngược trên bảng trung gian để lọc nhanh theo Loại thú / Độ tuổi / Nhu cầu
CREATE INDEX idx_ppt_pet_type ON product_pet_types(pet_type_id, product_id);
CREATE INDEX idx_pas_age_stage ON product_age_stages(age_stage_id, product_id);
CREATE INDEX idx_pun_usage_need ON product_usage_needs(usage_need_id, product_id);

-- Index lọc khoảng giá & tìm kiếm JSONB
CREATE INDEX idx_variants_product_price ON product_variants("productId", price) WHERE active;
CREATE INDEX idx_variants_attributes_gin ON product_variants USING GIN (attributes);

-- Index đơn hàng & thông báo theo User
CREATE INDEX idx_orders_user_created ON orders("userId", "createdAt" DESC);
CREATE INDEX idx_notifications_user_unread ON notifications("userId", read, "createdAt" DESC);

-- Indexes used by canonical TypeORM repositories.
CREATE INDEX idx_addresses_user ON addresses("userId");
CREATE UNIQUE INDEX uq_addresses_default ON addresses("userId") WHERE "isDefault";
CREATE UNIQUE INDEX uq_payment_transaction ON payments(method, transaction_id) WHERE transaction_id IS NOT NULL;
CREATE INDEX idx_payments_order ON payments(order_id, created_at DESC);
CREATE INDEX idx_notifications_user_created ON notifications("userId", "createdAt" DESC);
CREATE UNIQUE INDEX uq_social_user_provider ON social_accounts(user_id, provider);
CREATE INDEX idx_refresh_tokens_user ON refresh_tokens("userId");
CREATE INDEX idx_refresh_tokens_family ON refresh_tokens("familyId");
CREATE INDEX idx_products_species ON products(species);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created ON orders("createdAt");
CREATE INDEX idx_order_items_order ON order_items("orderId");
CREATE INDEX idx_order_events_order ON order_events("orderId");

-- Keep shared publication flag and original three-state publication status in sync.
-- An active-only create becomes ACTIVE; active=false becomes HIDDEN unless DRAFT
-- is explicitly supplied. DRAFT remains distinguishable from HIDDEN.
CREATE FUNCTION sync_product_publication() RETURNS trigger AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.status <> 'ACTIVE' THEN
            NEW.active := FALSE;
        ELSIF NOT NEW.active THEN
            NEW.status := 'HIDDEN';
        END IF;
    ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
        IF NEW.active IS DISTINCT FROM OLD.active AND NEW.active <> (NEW.status = 'ACTIVE') THEN
            RAISE EXCEPTION 'Conflicting product publication state';
        END IF;
        NEW.active := (NEW.status = 'ACTIVE');
    ELSIF NEW.active IS DISTINCT FROM OLD.active THEN
        NEW.status := CASE WHEN NEW.active THEN 'ACTIVE'::product_status ELSE 'HIDDEN'::product_status END;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER trg_product_publication BEFORE INSERT OR UPDATE ON products
FOR EACH ROW EXECUTE FUNCTION sync_product_publication();

-- Preserve both existing user verification fields as one consistent state.
CREATE FUNCTION sync_email_verification() RETURNS trigger AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW."emailVerifiedAt" IS NOT NULL THEN
            NEW."emailVerified" := TRUE;
        ELSIF NEW."emailVerified" THEN
            NEW."emailVerifiedAt" := now();
        END IF;
    ELSIF NEW."emailVerifiedAt" IS DISTINCT FROM OLD."emailVerifiedAt" THEN
        NEW."emailVerified" := NEW."emailVerifiedAt" IS NOT NULL;
    ELSIF NEW."emailVerified" IS DISTINCT FROM OLD."emailVerified" THEN
        IF NEW."emailVerified" THEN
            NEW."emailVerifiedAt" := now();
        ELSE
            NEW."emailVerifiedAt" := NULL;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER trg_user_verification BEFORE INSERT OR UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION sync_email_verification();

CREATE FUNCTION set_updated_at_camel() RETURNS trigger AS $$
BEGIN
    NEW."updatedAt" = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 9. ATTACH TRIGGERS
-- ============================================================================
CREATE TRIGGER trg_users_updated BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at_camel();
CREATE TRIGGER trg_addresses_updated BEFORE UPDATE ON user_addresses FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_pets_updated BEFORE UPDATE ON pet_profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_variants_updated BEFORE UPDATE ON product_variants FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_inventories_updated BEFORE UPDATE ON inventories FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_carts_updated BEFORE UPDATE ON carts FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_cart_items_updated BEFORE UPDATE ON cart_items FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_orders_updated BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION set_updated_at_camel();
CREATE TRIGGER trg_payments_updated BEFORE UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_reviews_updated BEFORE UPDATE ON reviews FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Additional schema required by the actual search module, absent in the old schema.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE FUNCTION search_normalize(input text) RETURNS text LANGUAGE sql STABLE STRICT AS $$
  SELECT trim(regexp_replace(lower(unaccent(input)), '[^a-z0-9]+', ' ', 'g'));
$$;

CREATE TABLE search_synonyms (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    group_key text NOT NULL,
    term text NOT NULL,
    term_norm text NOT NULL DEFAULT '',
    UNIQUE (group_key, term_norm)
);
CREATE FUNCTION normalize_synonym() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.term_norm := search_normalize(NEW.term);
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_synonyms_norm BEFORE INSERT OR UPDATE ON search_synonyms
FOR EACH ROW EXECUTE FUNCTION normalize_synonym();

CREATE TABLE search_queries (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    query_raw text NOT NULL,
    query_norm text NOT NULL,
    result_count int NOT NULL DEFAULT 0,
    match_type text NOT NULL,
    top_product_id uuid REFERENCES products(id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_search_queries_user ON search_queries(user_id, created_at DESC);
CREATE TABLE product_views (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    viewed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_product_views_user ON product_views(user_id, viewed_at DESC);

-- Live views ensure price, hidden status and stock cannot become stale after checkout.
CREATE VIEW product_search_docs AS
WITH RECURSIVE category_tree AS (
    SELECT id, ARRAY[id] AS path_ids, ARRAY[slug::text] AS path_slugs,
           name::text AS path_names, parent_id
    FROM categories
    UNION ALL
    SELECT t.id, c.id || t.path_ids, c.slug::text || t.path_slugs,
           c.name || ' ' || t.path_names, c.parent_id
    FROM category_tree t JOIN categories c ON c.id = t.parent_id
    WHERE NOT c.id = ANY(t.path_ids)
), category_paths AS (
    SELECT DISTINCT ON (id) id, path_ids, path_slugs, path_names
    FROM category_tree ORDER BY id, cardinality(path_ids) DESC
)
SELECT p.id AS product_id, p.slug, p.name, p."createdAt" AS created_at, c.id AS category_id,
       c.name AS category_name, c.slug AS category_slug,
       paths.path_ids AS category_path_ids, paths.path_slugs AS category_path_slugs,
       search_normalize(paths.path_names) AS category_norm,
       b.id AS brand_id, COALESCE(b.name, NULLIF(p.brand, '')) AS brand_name, b.slug AS brand_slug,
       v.min_price, v.max_price, COALESCE(v.in_stock, FALSE) AS in_stock,
       COALESCE(image.url, p.images ->> 0) AS thumbnail_url,
       p.avg_rating, p.review_count, p."soldCount" AS sold_count,
       COALESCE(pets.ids, ARRAY[]::uuid[]) AS pet_type_ids,
       COALESCE(pets.slugs, ARRAY[]::text[]) AS pet_type_slugs,
       COALESCE(pets.names, ARRAY[]::text[]) AS pet_type_names,
       search_normalize(p.name) AS name_norm,
       search_normalize(concat_ws(' ', p.name, p.slug, b.name, p.brand,
         paths.path_names, p.summary, p.description, p.sections::text,
         array_to_string(pets.names, ' '))) AS search_text
FROM products p
JOIN categories c ON c.id = p."categoryId" AND c.is_active
JOIN category_paths paths ON paths.id = c.id
LEFT JOIN brands b ON b.id = p.brand_id
JOIN LATERAL (
    SELECT MIN(price)::numeric AS min_price, MAX(price)::numeric AS max_price,
           bool_or(stock IS NULL OR stock > 0) AS in_stock
    FROM product_variants WHERE "productId" = p.id AND active
) v ON v.min_price IS NOT NULL
LEFT JOIN LATERAL (
    SELECT array_agg(pt.id ORDER BY pt.sort_order, pt.id) AS ids,
           array_agg(pt.slug::text ORDER BY pt.sort_order, pt.id) AS slugs,
           array_agg(pt.name::text ORDER BY pt.sort_order, pt.id) AS names
    FROM pet_types pt
    WHERE EXISTS (SELECT 1 FROM product_pet_types x WHERE x.product_id=p.id AND x.pet_type_id=pt.id)
) pets ON TRUE
LEFT JOIN LATERAL (
    SELECT url FROM product_images WHERE product_id=p.id
    ORDER BY is_primary DESC, sort_order, id LIMIT 1
) image ON TRUE
WHERE p.active;

CREATE VIEW search_vocabulary AS
SELECT word, word AS display, count(*)::int AS freq
FROM product_search_docs d
CROSS JOIN LATERAL regexp_split_to_table(d.search_text, ' +') AS words(word)
WHERE char_length(word) >= 2
GROUP BY word;

CREATE FUNCTION append_order_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."isStatusTransition" THEN
    INSERT INTO order_status_histories(order_id, changed_by, from_status, to_status, note, created_at)
    VALUES (NEW."orderId", NEW."changedBy",
      CASE WHEN NEW."fromStatus" = 'processing' THEN 'PACKING'::order_status
           ELSE upper(NEW."fromStatus")::order_status END,
      CASE WHEN NEW.status = 'processing' THEN 'PACKING'::order_status
           ELSE upper(NEW.status)::order_status END,
      NEW.note, NEW."createdAt");
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_order_status_history AFTER INSERT ON order_events
FOR EACH ROW EXECUTE FUNCTION append_order_history();
`);
  }
  async down(_q: QueryRunner): Promise<void> {
    throw new Error('This consolidated baseline can only be reset by rebuilding the development database.');
  }
}