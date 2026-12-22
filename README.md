# PawJoy — cửa hàng thú cưng

Monorepo pnpm:

| Thư mục | Nội dung |
|---|---|
| `apps/api` | NestJS 12 + TypeORM + PostgreSQL (cổng 3001) |
| `apps/web` | Next.js 16 (cổng 3000) |
| `packages/shared` | Kiểu, schema Zod, hàm tính giá dùng chung (**phải build trước khi chạy api/web**) |

Hợp đồng API: [docs/API.md](docs/API.md).

## Chạy bằng Docker (mọi máy có Docker)

```bash
docker compose --profile app up -d --build
```

Web: http://localhost:3000 — API: http://localhost:3001/api/v1 — Thư OTP: http://localhost:8025. Database được tạo và nạp dữ liệu mẫu tự động.

Đổi cấu trúc database: sửa entity **và** thêm migration; test e2e sẽ báo lỗi nếu hai bên lệch nhau. CI chạy trên Linux, Windows, macOS và dựng Docker trên x64, ARM.

## Yêu cầu

- Node.js ≥ 24 (đã thử với 24.8)
- pnpm 12.21.0 (khai báo trong `packageManager`; bật bằng `corepack enable`)
- Docker + Docker Compose (Postgres 17 và Mailpit cho dev)
- Các cổng trống: 3000, 3001, 5432, 1025, 8025

## Chạy nhanh (dev)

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
|---|---|---|
| Admin | `admin@pawjoy.vn` | `Admin@12345` |
| Khách | `khach@pawjoy.vn` | `Khach@12345` |
| Nhân viên tư vấn | `staff@pawjoy.vn` | `Staff@12345` |

Đăng ký tài khoản mới sẽ gửi OTP qua email; mở Mailpit tại http://localhost:8025 để lấy mã.

## Chức năng tùy chọn

Điền vào `apps/api/.env`; để trống thì chức năng đó tắt, phần còn lại vẫn chạy.

| Chức năng | Biến |
|---|---|
| Đăng nhập Google | `GOOGLE_CLIENT_IDS` và `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (web) |
| Trợ lý AI | `GEMINI_API_KEY` |
| Chuyển khoản QR | `BANK_ID`, `BANK_ACCOUNT_NO`, `BANK_ACCOUNT_NAME`, `PAYMENT_WEBHOOK_SECRET` |
| ZaloPay | `ZALOPAY_APP_ID`, `ZALOPAY_KEY1`, `ZALOPAY_KEY2` |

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

## Gặp lỗi thường gặp

- **`pnpm` báo `Cannot find module '.../pnpm.cjs'`**: corepack quá cũ so với pnpm 12. Chạy `npm i -g corepack@latest && corepack enable`, hoặc cài thẳng `npm i -g pnpm@12.21.0`.
- **API/web báo không tìm thấy `@pet-shop/shared`** (hoặc kiểu cũ sau khi sửa `packages/shared`): chạy lại `pnpm --filter @pet-shop/shared build` (hoặc để `pnpm --filter @pet-shop/shared dev` chạy ở chế độ watch).
- **API không kết nối được DB**: kiểm tra `docker compose ps` (postgres phải `healthy`) và `DATABASE_URL` trong `apps/api/.env`. Cổng 5432 bị Postgres khác chiếm thì tắt nó đi hoặc đổi cổng ở `docker-compose.yml` và `DATABASE_URL`.
- **Không nhận được email OTP**: Mailpit phải chạy (cổng 1025) và `SMTP_HOST=localhost`, `SMTP_PORT=1025`; thư xem tại http://localhost:8025.
- **Làm lại DB từ đầu**: `docker compose down -v` rồi chạy lại từ bước `docker compose up -d` và `pnpm --filter api seed`.
- **Web gọi API bị chặn CORS**: `WEB_ORIGIN` của API phải đúng địa chỉ web (mặc định `http://localhost:3000`).
