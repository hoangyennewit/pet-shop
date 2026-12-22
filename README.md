# PawJoy — Petshop E-Commerce Monorepo

Đồ án web thương mại điện tử thú cưng **PawJoy**, xây dựng bằng **Next.js 16 (App Router + Tailwind CSS v4)** và **NestJS 12 (PostgreSQL)**.

## Cấu trúc thư mục

```text
pet-shop/
├── .github/                # PR template & Issue templates
├── docs/                   # Link Figma, đặc tả API, sơ đồ CSDL
├── assets/                 # Ảnh tham chiếu giao diện từ Figma
├── apps/
│   ├── web/                # Frontend Next.js (App Router)
│   └── api/                # Backend NestJS
├── docker-compose.yml
├── package.json
└── pnpm-workspace.yaml
```

## Các màn hình đã dựng sẵn trong `apps/web`

- `/` — **Trang chủ**: Banner khuyến mãi chạy tự động (carousel), Hero tìm đồ nhanh cho Boss, Mua đồ chó mèo theo giống, Các sản phẩm nổi bật.
- `/profile` — **Thông tin cá nhân**: Xem thông tin, Chỉnh sửa thông tin cá nhân, Đổi mật khẩu, điều hướng Đơn hàng & Địa chỉ.
- `/cart` — **Giỏ hàng & Chọn mã giảm giá (Task 4)**: Thêm/sửa số lượng/xóa/chọn sản phẩm, modal chọn & áp dụng mã giảm giá (freeship, giảm %, giảm trực tiếp), tóm tắt đặt hàng.
- `/admin/products` — **Admin Quản lý sản phẩm (Task 7.1)**: 4 KPI cards, tìm kiếm & lọc (danh mục, thương hiệu, trạng thái), bảng sản phẩm, phân trang, modal Thêm/Sửa sản phẩm.
- `/admin/categories` — **Admin Quản lý danh mục (Task 7.1)**: 5 tab tiêu chí (Danh mục sản phẩm dạng cây cha–con, Thương hiệu, Loại thú cưng, Độ tuổi, Nhu cầu sử dụng) + form Thêm/Sửa danh mục.

## Cài đặt & Chạy

Cần có **Docker** (kèm Docker Compose) và **Node.js 22 trở lên**.

```bash
node scripts/setup.mjs   # tạo .env còn thiếu, tự sinh mật khẩu database và khóa JWT
```

### Cách 1: chạy toàn bộ bằng Docker

```bash
docker compose --profile app up -d --build
```

Web: http://localhost:3000 — API: http://localhost:3001/v1

### Cách 2: chạy để lập trình

Cần thêm pnpm 12.21.0 (`npm install -g pnpm@12.21.0`).

```bash
docker compose up -d          # Postgres (cổng 5434) và Redis
pnpm install
pnpm --filter api start:dev   # cửa sổ 1
pnpm --filter web dev         # cửa sổ 2
```

### Database

- Database mới được tạo tự động từ `apps/api/database/schema.sql`.
- Database đã tạo từ trước: chạy các file cập nhật (chạy lại nhiều lần không sao).

```bash
docker compose exec -T postgres psql -U petstore -d petstore_database < apps/api/database/migrations/support-chat.sql
docker compose exec -T postgres psql -U petstore -d petstore_database < apps/api/database/migrations/sync-entities.sql
```

Trên PowerShell, thay `<` bằng `Get-Content <file> -Raw | docker compose exec -T postgres psql ...`.

Database mới chưa có sản phẩm mẫu. Chatbot, đăng nhập Google và ZaloPay cần điền thêm khóa trong `apps/api/.env` (không điền thì các phần còn lại vẫn chạy).

## Quy ước Git cho nhóm

- **Nhánh chính**: `main` (ổn định để demo) và `dev` (tích hợp hằng ngày).
- **Nhánh làm việc**: Tách từ `dev`, đặt tên dạng `feat/fe-cart`, `feat/be-products`, `fix/profile-form`.
- **Commit message**: Dùng tiền tố `feat:`, `fix:`, `docs:`, `style:`, `chore:`.
- **Merge**: Tạo Pull Request vào `dev`, có ít nhất 1 thành viên duyệt trước khi merge.
