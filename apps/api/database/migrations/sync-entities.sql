-- Chạy trên database đã tạo từ trước (database mới đã có sẵn trong schema.sql). Chạy lại nhiều lần được.
CREATE EXTENSION IF NOT EXISTS "unaccent";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

ALTER TYPE payment_method ADD VALUE IF NOT EXISTS 'ZALOPAY';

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
