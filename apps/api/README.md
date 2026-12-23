# PawJoy API (NestJS 12 + TypeORM + PostgreSQL)

Hợp đồng endpoint: [../../docs/API.md](../../docs/API.md). Kiểu/schema dùng chung: `packages/shared`.

## Chạy

```bash
# từ thư mục gốc: bật Postgres + Mailpit (xem thư OTP tại http://localhost:8025)
docker compose up -d

cd apps/api
cp .env.example .env          # giá trị dev, đã gitignore
pnpm install
pnpm seed                     # build + chạy migration + nạp dữ liệu mẫu (chạy lại an toàn)
pnpm start:dev                # http://localhost:3001/api/v1  (health: /api/v1/health)
```

Migration chạy tự động khi API khởi động (`MIGRATIONS_RUN=true`). Không dùng `synchronize`.
Đổi schema: thêm lớp migration vào `src/database/migrations/` và đăng ký trong `migrations/index.ts`.

## Tài khoản demo (chỉ ở dev, sau `pnpm seed`)

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Admin | admin@pawjoy.vn | `Admin@12345` (hoặc `SEED_ADMIN_PASSWORD`) |
| Khách | khach@pawjoy.vn | `Khach@12345` |

Khách demo có 6 đơn đủ trạng thái; đơn đang giao có vị trí shipper và điểm giao ở Đà Nẵng.
Seed dev cũng tạo 10 mã miễn phí vận chuyển (`SHIPFREE01`-`SHIPFREE10`) và 10 mã giảm giá hệ thống (`PAWJOY5`, `PAWJOY10`, `PAWJOY15`, `PAWJOY20`, `PAWJOY25`, `DOG50K`, `CAT80K`, `PET100K`, `WOOF12`, `MEOW10`); mã không giới hạn lượt dùng và có hiệu lực một năm kể từ lần seed gần nhất.
Seed ở production: bắt buộc đặt `SEED_ADMIN_PASSWORD`, không tạo khách, đơn demo hoặc mã giảm giá demo.

## Kiểm thử

```bash
pnpm test        # unit (Vitest): OTP, mật khẩu, khóa đăng nhập, máy trạng thái đơn, tổng tiền, cấu hình
pnpm test:e2e    # e2e (supertest) trên DB riêng petshop_test (tự tạo/xóa trên Postgres dev); mail được giả lập
pnpm lint        # oxlint
pnpm build       # nest build
```

## Cấu trúc

```
src/
  config/env.ts          # đọc + kiểm tra biến môi trường (fail fast ở production)
  common/                # guard (JWT, roles), filter lỗi → ApiError, pipe Zod, utils (scrypt, jwt, crypto)
  database/              # entities, migrations, data-source, seed/
  modules/               # auth, user, catalog, order, notification, mail, admin, health
```

## Bảo mật (tóm tắt)

- Mật khẩu: scrypt + salt, so sánh timing-safe; email không tồn tại vẫn tốn thời gian băm tương đương.
- Access token JWT HS256 (15 phút); guard nạp lại user từ DB nên khóa tài khoản có hiệu lực ngay.
- Refresh token ngẫu nhiên, lưu SHA-256, cookie `pj_rt` httpOnly/SameSite=Lax/Secure(prod), xoay vòng; dùng lại token cũ (ngoài 10 giây leeway cho request song song) thì thu hồi cả chuỗi.
- OTP 6 số lưu HMAC-SHA256 (gắn userId), hạn 10 phút, tối đa 5 lần sai, gửi lại cách 60 giây và tối đa 5 lần/giờ.
- Khóa tạm 15 phút sau 5 lần đăng nhập sai; throttler toàn cục (`THROTTLE_LIMIT`/phút) và chặt hơn ở `/auth/*` (`AUTH_THROTTLE_LIMIT`).
- Helmet, CORS chỉ `WEB_ORIGIN` (credentials), body JSON ≤ 32 KB, tắt `x-powered-by`, truy vấn tham số hóa, lỗi 500 không lộ chi tiết.
- Production bắt buộc `DATABASE_URL`, `JWT_SECRET`, `OTP_SECRET` (≥ 32 ký tự, khác nhau), `WEB_ORIGIN`, `SMTP_HOST`. Đặt `TRUST_PROXY` nếu chạy sau reverse proxy để rate limit theo đúng IP.
