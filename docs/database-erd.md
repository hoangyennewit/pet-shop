# PawJoy — Sơ đồ Cơ Sở Dữ Liệu (PostgreSQL ERD)

Schema SQL chi tiết đã được khởi tạo trên nhánh `origin/feature/auth` tại `apps/api/database/schema.sql`.

## Các nhóm bảng chính

```mermaid
erDiagram
    users ||--o{ user_addresses : has
    users ||--o{ pet_profiles : owns
    users ||--o| carts : has
    users ||--o{ orders : places
    categories ||--o{ categories : parent_of
    categories ||--o{ products : contains
    brands ||--o{ products : manufactures
    products ||--o{ product_variants : has
    products ||--o{ product_images : has
    product_variants ||--o| inventories : tracks
    carts ||--o{ cart_items : contains
    product_variants ||--o{ cart_items : referenced_by
    promotions ||--o{ orders : applied_to
    orders ||--o{ order_items : contains
    orders ||--o{ payments : paid_by
```

## Danh sách bảng theo chức năng

- **Tài khoản & Hồ sơ**: `users`, `user_sessions`, `social_accounts`, `verification_tokens`, `user_addresses`, `pet_profiles`
- **Sản phẩm & Danh mục (Task 7.1)**: `categories`, `brands`, `pet_types`, `age_stages`, `usage_needs`, `products`, `product_variants`, `product_images`, `product_pet_types`, `product_age_stages`, `product_usage_needs`, `inventories`, `inventory_logs`
- **Giỏ hàng & Khuyến mãi (Task 4)**: `carts`, `cart_items`, `promotions`
- **Đơn hàng & Thanh toán (Task 5 & 6)**: `orders`, `order_items`, `order_status_histories`, `payments`, `reviews`, `notifications`
