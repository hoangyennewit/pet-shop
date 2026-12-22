-- ============================================================================
-- 1. EXTENSIONS & HELPER FUNCTIONS
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto"; -- Dùng cho gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "unaccent"; -- Hỗ trợ tìm kiếm tiếng Việt không dấu
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- So khớp gần đúng khi tìm kiếm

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
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20) UNIQUE,
    password_hash VARCHAR(255), -- Nullable nếu đăng nhập OAuth
    full_name VARCHAR(150) NOT NULL,
    avatar_url TEXT,
    role user_role NOT NULL DEFAULT 'CUSTOMER',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    email_verified_at TIMESTAMPTZ, -- NULL = chưa xác thực email
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(180) UNIQUE NOT NULL,
    icon_url TEXT,
    sort_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    brand_id UUID REFERENCES brands(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(280) UNIQUE NOT NULL,
    summary TEXT,
    description TEXT,
    specifications JSONB NOT NULL DEFAULT '{}'::jsonb,
    avg_rating NUMERIC(2, 1) NOT NULL DEFAULT 0.0,
    review_count INT NOT NULL DEFAULT 0,
    sold_count INT NOT NULL DEFAULT 0,
    status product_status NOT NULL DEFAULT 'DRAFT',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    sku VARCHAR(100) UNIQUE NOT NULL,
    variant_name VARCHAR(150) NOT NULL, -- VD: "Túi 2kg", "Size L - Xanh dương"
    attributes JSONB NOT NULL DEFAULT '{}'::jsonb,
    price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
    compare_at_price NUMERIC(12, 2) CHECK (compare_at_price >= 0),
    weight_gram INT NOT NULL DEFAULT 0 CHECK (weight_gram >= 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_code VARCHAR(30) UNIQUE NOT NULL,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    promotion_id UUID REFERENCES promotions(id) ON DELETE SET NULL,
    shipping_address JSONB NOT NULL, -- Snapshot địa chỉ lúc đặt hàng
    subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
    shipping_fee NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
    discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
    status order_status NOT NULL DEFAULT 'PENDING',
    note TEXT,
    cancel_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
    product_name VARCHAR(255) NOT NULL, -- Snapshot tên SP
    variant_name VARCHAR(150) NOT NULL, -- Snapshot biến thể
    sku VARCHAR(100) NOT NULL,
    thumbnail_url TEXT,
    unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
    quantity INT NOT NULL CHECK (quantity > 0),
    total_price NUMERIC(12, 2) NOT NULL CHECK (total_price >= 0)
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
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type notification_type NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    reference_url TEXT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- MODULE: SUPPORT CHAT (Khách nhắn tin với nhân viên tư vấn)
-- ============================================================================
CREATE TABLE support_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE, -- mỗi khách một hội thoại
    customer_last_read_id BIGINT NOT NULL DEFAULT 0,
    staff_last_read_id BIGINT NOT NULL DEFAULT 0, -- hộp thư chung của cả nhóm nhân viên
    last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE support_messages (
    id BIGSERIAL PRIMARY KEY,
    conversation_id UUID NOT NULL REFERENCES support_conversations(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
    from_staff BOOLEAN NOT NULL,
    body TEXT NOT NULL DEFAULT '',
    image_data TEXT, -- ảnh đã nén ở trình duyệt, dạng data URL
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (body <> '' OR image_data IS NOT NULL)
);

CREATE INDEX idx_support_messages_conversation ON support_messages(conversation_id, id);

-- ============================================================================
-- MODULE: SEARCH (Tìm kiếm không dấu, gợi ý, lịch sử tìm kiếm / xem sản phẩm)
-- ============================================================================
-- Phải cho kết quả giống QueryNormalizer phía API: bỏ dấu, chữ thường, chỉ giữ a-z 0-9.
CREATE OR REPLACE FUNCTION search_normalize(input TEXT)
RETURNS TEXT AS $$
    SELECT btrim(regexp_replace(lower(public.unaccent('public.unaccent', coalesce(input, ''))), '[^a-z0-9]+', ' ', 'g'));
$$ LANGUAGE sql IMMUTABLE PARALLEL SAFE;

CREATE TABLE IF NOT EXISTS search_synonyms (
    group_key VARCHAR(100) NOT NULL,
    term VARCHAR(150) NOT NULL,
    term_norm TEXT GENERATED ALWAYS AS (search_normalize(term)) STORED,
    PRIMARY KEY (group_key, term)
);

CREATE TABLE IF NOT EXISTS search_queries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    query_raw TEXT NOT NULL,
    query_norm TEXT NOT NULL,
    result_count INT NOT NULL DEFAULT 0,
    match_type VARCHAR(20) NOT NULL,
    top_product_id UUID REFERENCES products(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_search_queries_user ON search_queries(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS product_views (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_product_views_user ON product_views(user_id, viewed_at DESC);

-- Mỗi sản phẩm đang bán một dòng. API làm mới view này khi khởi động và khi reindex.
CREATE MATERIALIZED VIEW IF NOT EXISTS product_search_docs AS
WITH RECURSIVE category_path AS (
    SELECT id, ARRAY[id] AS ids, ARRAY[slug::text] AS slugs, name::text AS names
      FROM categories WHERE parent_id IS NULL
    UNION ALL
    SELECT c.id, p.ids || c.id, p.slugs || c.slug::text, p.names || ' ' || c.name
      FROM categories c
      JOIN category_path p ON p.id = c.parent_id
)
SELECT
    p.id AS product_id,
    p.slug::text AS slug,
    p.name::text AS name,
    c.id AS category_id,
    c.name::text AS category_name,
    c.slug::text AS category_slug,
    cp.ids AS category_path_ids,
    cp.slugs AS category_path_slugs,
    search_normalize(cp.names) AS category_norm,
    b.id AS brand_id,
    b.name::text AS brand_name,
    b.slug::text AS brand_slug,
    COALESCE(price.min_price, 0) AS min_price,
    COALESCE(price.max_price, 0) AS max_price,
    COALESCE(price.in_stock, FALSE) AS in_stock,
    image.url AS thumbnail_url,
    p.avg_rating,
    p.review_count,
    p.sold_count,
    pets.ids AS pet_type_ids,
    pets.slugs AS pet_type_slugs,
    pets.names AS pet_type_names,
    search_normalize(p.name) AS name_norm,
    search_normalize(concat_ws(' ', p.name, b.name, cp.names, array_to_string(pets.names, ' '), p.summary)) AS search_text
FROM products p
JOIN categories c ON c.id = p.category_id AND c.is_active
JOIN category_path cp ON cp.id = c.id
LEFT JOIN brands b ON b.id = p.brand_id
LEFT JOIN LATERAL (
    SELECT min(v.price) AS min_price, max(v.price) AS max_price,
           bool_or(COALESCE(i.quantity_on_hand - i.quantity_reserved, 0) > 0) AS in_stock
      FROM product_variants v
      LEFT JOIN inventories i ON i.variant_id = v.id
     WHERE v.product_id = p.id AND v.is_active
) price ON TRUE
LEFT JOIN LATERAL (
    SELECT pi.url FROM product_images pi
     WHERE pi.product_id = p.id
     ORDER BY pi.is_primary DESC, pi.sort_order
     LIMIT 1
) image ON TRUE
LEFT JOIN LATERAL (
    SELECT COALESCE(array_agg(pt.id ORDER BY pt.sort_order, pt.id), '{}') AS ids,
           COALESCE(array_agg(pt.slug::text ORDER BY pt.sort_order, pt.id), '{}') AS slugs,
           COALESCE(array_agg(pt.name::text ORDER BY pt.sort_order, pt.id), '{}') AS names
      FROM product_pet_types ppt
      JOIN pet_types pt ON pt.id = ppt.pet_type_id
     WHERE ppt.product_id = p.id
) pets ON TRUE
WHERE p.status = 'ACTIVE';

-- Bắt buộc có chỉ mục duy nhất để REFRESH ... CONCURRENTLY.
CREATE UNIQUE INDEX IF NOT EXISTS uq_product_search_docs_id ON product_search_docs(product_id);
CREATE INDEX IF NOT EXISTS idx_product_search_docs_text ON product_search_docs USING GIN (search_text gin_trgm_ops);

-- Từ vựng lấy từ tên sản phẩm: dùng để gợi ý và sửa lỗi gõ.
CREATE MATERIALIZED VIEW IF NOT EXISTS search_vocabulary AS
SELECT search_normalize(token) AS word,
       min(lower(token)) AS display,
       count(*)::int AS freq
  FROM products p
 CROSS JOIN LATERAL regexp_split_to_table(p.name, '\s+') AS token
 WHERE p.status = 'ACTIVE' AND search_normalize(token) <> ''
 GROUP BY 1;

-- ============================================================================
-- 8. INDEXES (Tối ưu tìm kiếm & lọc đa chiều)
-- ============================================================================
-- Auth: tra cứu refresh token theo bản băm, tra phiên theo user / họ token
CREATE UNIQUE INDEX uq_user_sessions_token_hash ON user_sessions(refresh_token_hash);
CREATE INDEX idx_user_sessions_user ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_family ON user_sessions(family_id);
CREATE INDEX idx_social_accounts_user ON social_accounts(user_id);
CREATE INDEX idx_verification_tokens_user ON verification_tokens(user_id, type);

CREATE INDEX idx_products_category ON products(category_id) WHERE status = 'ACTIVE';
CREATE INDEX idx_products_brand ON products(brand_id) WHERE status = 'ACTIVE';
CREATE INDEX idx_products_sold_rating ON products(sold_count DESC, avg_rating DESC) WHERE status = 'ACTIVE';

-- Index đảo ngược trên bảng trung gian để lọc nhanh theo Loại thú / Độ tuổi / Nhu cầu
CREATE INDEX idx_ppt_pet_type ON product_pet_types(pet_type_id, product_id);
CREATE INDEX idx_pas_age_stage ON product_age_stages(age_stage_id, product_id);
CREATE INDEX idx_pun_usage_need ON product_usage_needs(usage_need_id, product_id);

-- Index lọc khoảng giá & tìm kiếm JSONB
CREATE INDEX idx_variants_product_price ON product_variants(product_id, price) WHERE is_active = TRUE;
CREATE INDEX idx_variants_attributes_gin ON product_variants USING GIN (attributes);

-- Index đơn hàng & thông báo theo User
CREATE INDEX idx_orders_user_created ON orders(user_id, created_at DESC);
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read, created_at DESC);

-- ============================================================================
-- 9. ATTACH TRIGGERS
-- ============================================================================
CREATE TRIGGER trg_users_updated BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_addresses_updated BEFORE UPDATE ON user_addresses FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_pets_updated BEFORE UPDATE ON pet_profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_variants_updated BEFORE UPDATE ON product_variants FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_inventories_updated BEFORE UPDATE ON inventories FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_carts_updated BEFORE UPDATE ON carts FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_cart_items_updated BEFORE UPDATE ON cart_items FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_orders_updated BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_payments_updated BEFORE UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_reviews_updated BEFORE UPDATE ON reviews FOR EACH ROW EXECUTE FUNCTION set_updated_at();