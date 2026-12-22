# PawJoy — Petshop E-Commerce Monorepo

Đồ án web thương mại điện tử thú cưng **PawJoy**, xây dựng theo mô hình monorepo pnpm với **Next.js 16 (App Router + Tailwind CSS v4)**, **NestJS 12 (TypeORM + PostgreSQL)** và gói dùng chung **`@pet-shop/shared`**.

Hợp đồng API: [docs/API.md](docs/API.md).

## Cấu trúc thư mục

| Thư mục | Nội dung |
| :--- | :--- |
| `apps/api` | NestJS 12 + TypeORM + PostgreSQL (cổng 3001) |
| `apps/web` | Next.js 16 + App Router + Tailwind CSS v4 (cổng 3000) |
| `packages/shared` | Kiểu, schema Zod, hàm tính giá dùng chung (**phải build trước khi chạy api/web**) |

```text
pet-shop/
├── .github/                # PR template & Issue templates
├── docs/                   # Link Figma, đặc tả API (API.md), sơ đồ CSDL
├── assets/                 # Ảnh tham chiếu giao diện từ Figma
├── apps/
│   ├── web/                # Frontend Next.js (App Router)
│   └── api/                # Backend NestJS
├── packages/
│   └── shared/             # Kiểu, schema Zod, hàm tính giá dùng chung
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

## Yêu cầu

- Node.js ≥ 24 (đã thử với 24.8)
- pnpm 12.21.0 (khai báo trong `packageManager`; bật bằng `corepack enable`)
- Docker + Docker Compose (Postgres 17 và Mailpit cho dev)
- Các cổng trống: 3000, 3001, 5432, 1025, 8025

## Cài đặt & Chạy nhanh (dev)

Chạy từ thư mục gốc repo:

```bash
docker compose up -d                          # Postgres (5432) + Mailpit (SMTP 1025, xem thư OTP tại http://localhost:8025)
pnpm install
pnpm --filter @pet-shop/shared build          # bắt buộc, api và web import từ packages/shared/dist
cp apps/api/.env.example apps/api/.env
pnpm --filter api seed                        # build api, chạy migration, nạp dữ liệu mẫu (chạy lại an toàn)
pnpm --filter api start:dev                   # API: http://localhost:3001/api/v1 (health: /api/v1/health)
```

Mở terminal thứ hai:

```bash
cp apps/web/.env.example apps/web/.env.local
pnpm --filter web dev                         # Web: http://localhost:3000
```

Tài khoản mẫu (sau khi seed):

| Vai trò | Email | Mật khẩu |
| :--- | :--- | :--- |
| Admin | `admin@pawjoy.vn` | `Admin@12345` |
| Khách | `khach@pawjoy.vn` | `Khach@12345` |

Đăng ký tài khoản mới sẽ gửi OTP qua email; mở Mailpit tại http://localhost:8025 để lấy mã.

## Kiểm thử

```bash
pnpm --filter @pet-shop/shared test
pnpm --filter api test            # unit
pnpm --filter api test:e2e        # cần Postgres đang chạy; tự tạo/xóa DB petshop_test
pnpm --filter api lint
pnpm --filter web test
pnpm --filter web typecheck
```

## Biến môi trường

- API: `apps/api/.env` (mẫu `apps/api/.env.example`; giá trị mẫu chỉ dùng cho dev). Production bắt buộc `DATABASE_URL`, `JWT_SECRET`, `OTP_SECRET` (≥ 32 ký tự, khác nhau), `WEB_ORIGIN`, `SMTP_HOST`. Chi tiết: [apps/api/README.md](apps/api/README.md).
- Web: `apps/web/.env.local` (mẫu `apps/web/.env.example`), `NEXT_PUBLIC_API_URL` trỏ tới API.

## Quy ước Git cho nhóm

- **Nhánh chính**: `main` (ổn định để demo) và `dev` (tích hợp hằng ngày).
- **Nhánh làm việc**: Tách từ `dev`, đặt tên dạng `feat/fe-cart`, `feat/be-products`, `fix/profile-form`.
- **Commit message**: Dùng tiền tố `feat:`, `fix:`, `docs:`, `style:`, `chore:`.
- **Merge**: Tạo Pull Request vào `dev`, có ít nhất 1 thành viên duyệt trước khi merge.

## Gặp lỗi thường gặp

- **`pnpm` báo `Cannot find module '.../pnpm.cjs'`**: corepack quá cũ so với pnpm 12. Chạy `npm i -g corepack@latest && corepack enable`, hoặc cài thẳng `npm i -g pnpm@12.21.0`.
- **API/web báo không tìm thấy `@pet-shop/shared`** (hoặc kiểu cũ sau khi sửa `packages/shared`): chạy lại `pnpm --filter @pet-shop/shared build` (hoặc để `pnpm --filter @pet-shop/shared dev` chạy ở chế độ watch).
- **API không kết nối được DB**: kiểm tra `docker compose ps` (postgres phải `healthy`) và `DATABASE_URL` trong `apps/api/.env`. Cổng 5432 bị Postgres khác chiếm thì tắt nó đi hoặc đổi cổng ở `docker-compose.yml` và `DATABASE_URL`.
- **Không nhận được email OTP**: Mailpit phải chạy (cổng 1025) và `SMTP_HOST=localhost`, `SMTP_PORT=1025`; thư xem tại http://localhost:8025.
- **Làm lại DB từ đầu**: `docker compose down -v` rồi chạy lại từ bước `docker compose up -d` và `pnpm --filter api seed`.
- **Web gọi API bị chặn CORS**: `WEB_ORIGIN` của API phải đúng địa chỉ web (mặc định `http://localhost:3000`).