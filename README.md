# PawJoy — cửa hàng thú cưng

Monorepo pnpm: `apps/api` (NestJS 12 + TypeORM + Postgres), `apps/web` (Next.js 16), `packages/shared` (kiểu, schema Zod, hàm tính giá dùng chung). Hợp đồng API: [docs/API.md](docs/API.md).

## Chạy nhanh (dev)
```bash
docker compose up -d                      # Postgres + Mailpit (xem email OTP tại http://localhost:8025)
pnpm install
pnpm --filter @pet-shop/shared build
cp apps/api/.env.example apps/api/.env
pnpm --filter api seed                    # tạo bảng (migration) + dữ liệu mẫu
pnpm --filter api start:dev               # http://localhost:3001/api/v1
cp apps/web/.env.example apps/web/.env.local
pnpm --filter web dev                     # http://localhost:3000
```
Tài khoản mẫu: admin `admin@pawjoy.vn` / `Admin@12345`; khách `khach@pawjoy.vn` / `Khach@12345`.

## Kiểm thử
`pnpm --filter @pet-shop/shared test`, `pnpm --filter api test`, `pnpm --filter api test:e2e` (cần Postgres), `pnpm --filter web test`.
