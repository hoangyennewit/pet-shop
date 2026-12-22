import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migration để bổ sung từ vựng và từ đồng nghĩa cho chức năng tìm kiếm.
 * Bổ sung phần từ đồng nghĩa và từ vựng từ search.sql gốc sau MergedBaseline.
 * Không tạo lại bảng hoặc chuyển live views thành materialized views.
 * Có thể áp dụng trên database đã seed; giữ nguyên đơn hàng và thanh toán.
 */
export class SearchVocabulary1766000020000 implements MigrationInterface {
  readonly name = 'SearchVocabulary1766000020000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(String.raw`
CREATE INDEX IF NOT EXISTS idx_search_synonyms_term
  ON search_synonyms (term_norm);

CREATE INDEX IF NOT EXISTS idx_search_queries_norm_created
  ON search_queries (query_norm, created_at DESC);

-- Dùng trigger trg_synonyms_norm của baseline để tính term_norm.
-- Không ghi đè từ đồng nghĩa đã tồn tại.
INSERT INTO search_synonyms (group_key, term) VALUES
 ('thuc-an','thức ăn'),('thuc-an','đồ ăn'),('thuc-an','food'),('thuc-an','hạt'),('thuc-an','thực phẩm'),
 ('thuc-an-uot','pate'),('thuc-an-uot','thức ăn ướt'),('thuc-an-uot','wet food'),
 ('banh-thuong','bánh thưởng'),('banh-thuong','snack'),('banh-thuong','treat'),('banh-thuong','treats'),('banh-thuong','đồ ăn vặt'),('banh-thuong','ăn vặt'),
 ('bat-an','bát'),('bat-an','chén'),('bat-an','bowl'),('bat-an','dish'),
 ('binh-nuoc','bình nước'),('binh-nuoc','bình uống nước'),('binh-nuoc','water bottle'),
 ('do-choi','đồ chơi'),('do-choi','toy'),('do-choi','toys'),
 ('xuong-gam','xương gặm'),('xuong-gam','đồ gặm'),('xuong-gam','bone'),('xuong-gam','chew'),
 ('vong-co','vòng cổ'),('vong-co','dây đeo cổ'),('vong-co','collar'),
 ('day-dat','dây dắt'),('day-dat','dây xích'),('day-dat','leash'),
 ('phu-kien','phụ kiện'),('phu-kien','accessory'),('phu-kien','accessories'),
 ('chuong','chuồng'),('chuong','lồng'),('chuong','cage'),('chuong','cũi'),
 ('giuong','giường'),('giuong','nệm'),('giuong','ổ nằm'),('giuong','bed'),
 ('cat-ve-sinh','cát vệ sinh'),('cat-ve-sinh','cát mèo'),('cat-ve-sinh','litter'),
 ('sua-tam','sữa tắm'),('sua-tam','dầu gội'),('sua-tam','shampoo'),
 ('luoc','lược'),('luoc','bàn chải'),('luoc','brush'),('luoc','comb'),
 ('ao','áo'),('ao','quần áo'),('ao','clothes'),('ao','outfit'),
 ('tui-van-chuyen','túi vận chuyển'),('tui-van-chuyen','balo'),('tui-van-chuyen','carrier'),
 ('cao-mong','cào móng'),('cao-mong','trụ cào'),('cao-mong','scratcher'),('cao-mong','scratching post'),
 ('cho','chó'),('cho','cún'),('cho','dog'),('cho','puppy'),
 ('meo','mèo'),('meo','miu'),('meo','cat'),('meo','kitten'),
 ('vitamin','vitamin'),('vitamin','thực phẩm chức năng'),('vitamin','supplement')
ON CONFLICT (group_key, term_norm) DO NOTHING;

-- Giữ nguyên interface word/display/freq mà PostgresSearchEngine đang dùng.
-- Kết hợp văn bản tìm kiếm hiện tại và từ vựng có dấu trong search.sql gốc.
CREATE OR REPLACE VIEW search_vocabulary AS
WITH source_terms(text_value, weight) AS (
  SELECT d.search_text, 1 FROM product_search_docs d
  UNION ALL SELECT d.name::text, 3 FROM product_search_docs d
  UNION ALL SELECT c.name::text, 3 FROM categories c WHERE c.is_active
  UNION ALL SELECT b.name::text, 3 FROM brands b
  UNION ALL SELECT t.name::text, 5 FROM pet_types t
  UNION ALL SELECT a.name::text, 2 FROM age_stages a
  UNION ALL SELECT u.name::text, 2 FROM usage_needs u
  UNION ALL SELECT s.term::text, 2 FROM search_synonyms s
), tokens AS (
  SELECT search_normalize(token.value) AS word,
         lower(token.value) AS display,
         source_terms.weight
  FROM source_terms
  CROSS JOIN LATERAL regexp_split_to_table(source_terms.text_value, '[[:space:][:punct:]]+') AS token(value)
), variants AS (
  SELECT word, display, SUM(weight)::bigint AS variant_freq
  FROM tokens
  WHERE word ~ '^[a-z0-9]{2,40}$'
  GROUP BY word, display
)
SELECT DISTINCT ON (word)
       word::text AS word,
       display::text AS display,
       (SUM(variant_freq) OVER (PARTITION BY word))::int AS freq
FROM variants
ORDER BY word, (display <> word) DESC, variant_freq DESC, display;

ANALYZE search_synonyms;
`);
  }

  async down(_q: QueryRunner): Promise<void> {
    // Không xóa từ đồng nghĩa có thể đã được người dùng sửa/thêm sau migration.
    throw new Error('SearchVocabulary is forward-only; use a new migration to change vocabulary.');
  }
}