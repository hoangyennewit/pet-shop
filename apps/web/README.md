# PawJoy — web (Next.js 16)

Giao diện cửa hàng thú cưng + trang quản trị. Gọi API NestJS (`apps/api`) theo hợp đồng `docs/API.md`; kiểu DTO và schema Zod lấy từ `@pet-shop/shared`.

## Chạy

```bash
# gốc repo: cài dependency, build package dùng chung
pnpm install
pnpm --filter @pet-shop/shared build
# chạy API ở cổng 3001 (xem apps/api), sau đó:
cd apps/web
cp .env.example .env.local
pnpm dev            # http://localhost:3000
pnpm build && pnpm start
```

Kiểm tra: `pnpm typecheck`, `pnpm lint`, `pnpm test` (Vitest: api client/refresh, giỏ hàng, định dạng, phân trang, URL cửa hàng).

## Biến môi trường

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001/api/v1` | URL API cho trình duyệt (gọi kèm cookie `credentials: "include"`) |
| `API_URL` | = `NEXT_PUBLIC_API_URL` | (tuỳ chọn) URL API cho fetch phía server của catalog |

API phải đặt `WEB_ORIGIN` trùng origin của web (CORS + cookie refresh).

## Route

| Route | Mô tả |
|---|---|
| `/shop`, `/shop/[species]`, `/shop/[species]/[category]` | Danh mục + danh sách (tìm `?q=`, `?type=product\|service`, `?sort=`, "Xem thêm") — render server, cache bằng `use cache` |
| `/products/[slug]` | Chi tiết sản phẩm/dịch vụ, biến thể, tồn kho, liên quan |
| `/cart`, `/checkout` | Giỏ hàng (localStorage) và đặt hàng (cần đăng nhập) |
| `/register` → `/verify-otp` → `/login` | Đăng ký, xác thực OTP email, đăng nhập (`?next=` chỉ nhận đường dẫn nội bộ) |
| `/account/profile`, `/account/orders`, `/account/orders/[id]`, `/account/notifications` | Hồ sơ + đổi mật khẩu, lịch sử đơn, theo dõi (timeline + bản đồ Leaflet, polling 15s khi đang giao), thông báo |
| `/admin`, `/admin/customers`, `/admin/customers/[id]`, `/admin/orders` | Quản trị (role admin): thống kê, khách hàng (khóa/mở khóa, xem đơn), đơn hàng (chuyển trạng thái, vị trí giao) |

## Kiến trúc ngắn gọn

- `src/lib/api/client.ts`: client fetch có kiểu, access token **chỉ trong bộ nhớ**, tự `POST /auth/refresh` một lần khi 401 (các request đồng thời dùng chung một lần refresh). `endpoints.ts` gom các lời gọi theo module.
- `src/features/*` chia theo module như backend (auth, cart, catalog, order, notification, user, admin). `src/components/ui` là UI kit dùng chung.
- Bảo vệ `/account/*` và `/admin/*` bằng `RequireAuth` phía client (token không nằm trong cookie của web nên server Next không kiểm tra được); quyền thật do API kiểm tra ở mọi request.
- Giỏ hàng lưu `{variantId, productSlug, quantity}`; giá/tồn kho luôn lấy lại từ `GET /products/:slug` khi hiển thị.
