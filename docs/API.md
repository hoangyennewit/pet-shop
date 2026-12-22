# PawJoy API — hợp đồng giữa backend và frontend

Base URL dev: `http://localhost:3001/api/v1`. JSON. Mọi kiểu dữ liệu + schema Zod nằm ở `@pet-shop/shared` (packages/shared). **Không tự định nghĩa lại**: import từ đó.
Lỗi luôn có dạng `ApiError` ({statusCode, code, message, details?}). Validation lỗi: 400, code `VALIDATION_FAILED`, details = danh sách {path, message}.

## Xác thực & bảo mật
- Access token: JWT (HS256, 15 phút) trong header `Authorization: Bearer <token>`. Frontend giữ trong bộ nhớ (không localStorage).
- Refresh token: chuỗi ngẫu nhiên, lưu **hash** trong DB, gửi qua cookie `pj_rt` (httpOnly, SameSite=Lax, Secure khi production, path `/api/v1/auth`), xoay vòng mỗi lần refresh, phát hiện tái sử dụng thì thu hồi cả chuỗi. 7 ngày.
- Mật khẩu: scrypt (node:crypto) + salt, so sánh timing-safe. OTP: 6 số, lưu HMAC, hạn 10 phút, tối đa 5 lần nhập sai (rồi phải gửi lại), gửi lại cách nhau 60s, tối đa 5 lần/giờ.
- Rate limit (throttler) toàn cục + chặt hơn ở /auth/*. Khóa tạm tài khoản sau 5 lần đăng nhập sai (15 phút). Helmet, CORS chỉ cho `WEB_ORIGIN`, body limit nhỏ. Không lộ việc email có tồn tại hay không ở resend-otp/login (thông báo chung).
- CORS dùng credentials; frontend gọi với `credentials: "include"`.

## Auth
| Method | Path | Body | Trả về |
|---|---|---|---|
| POST | /auth/register | RegisterInput | 201 RegisterResponse (tạo user chưa xác thực + gửi OTP qua email) |
| POST | /auth/verify-otp | VerifyOtpInput | AuthResponse + set cookie refresh |
| POST | /auth/resend-otp | ResendOtpInput | 200 RegisterResponse-like {email, otpExpiresAt, resendAfter} (luôn 200 dù email lạ) |
| POST | /auth/forgot-password | ForgotPasswordInput `{email}` | 200 `{email, otpExpiresAt, resendAfter}` (luôn 200 dù email lạ/chưa xác thực; gửi OTP đặt lại, cách nhau 60s) |
| POST | /auth/reset-password | ResetPasswordInput `{email, otp, newPassword}` | 204; OTP sai/hết hạn → 400 `OTP_INVALID`/`OTP_EXPIRED`; thu hồi mọi refresh token, gửi mail báo đổi mật khẩu |
| POST | /auth/login | LoginInput | AuthResponse + cookie. Chưa xác thực email → 403 code `EMAIL_NOT_VERIFIED`. Sai → 401 `INVALID_CREDENTIALS`. Khóa → 429 `ACCOUNT_LOCKED`. Tài khoản bị admin khóa → 403 `ACCOUNT_DISABLED` |
| POST | /auth/refresh | (cookie) | AuthResponse + cookie mới |
| POST | /auth/logout | (cookie) | 204, xóa cookie |
Mã lỗi OTP: `OTP_INVALID` (400), `OTP_EXPIRED` (400), `OTP_TOO_MANY_ATTEMPTS` (429), `OTP_RESEND_TOO_SOON` (429, details.retryAfter giây).

## Người dùng (cần đăng nhập)
- GET /users/me → UserDto
- PATCH /users/me (UpdateProfileInput) → UserDto
- POST /users/me/change-password (ChangePasswordInput) → 204; thu hồi mọi refresh token cũ

### Sổ địa chỉ (cần đăng nhập; tối đa 10, chỉ thấy địa chỉ của mình)
| Method | Path | Body | Trả về |
|---|---|---|---|
| GET | /users/me/addresses | — | AddressDto[] (mặc định lên đầu) |
| POST | /users/me/addresses | AddressInput `{label?, name, phone, address, lat?, lng?, isDefault?}` | 201 AddressDto; địa chỉ đầu tiên tự là mặc định; quá 10 → 400 `ADDRESS_LIMIT` |
| PATCH | /users/me/addresses/:id | UpdateAddressInput | AddressDto (404 nếu không phải của mình) |
| POST | /users/me/addresses/:id/default | — | AddressDto |
| DELETE | /users/me/addresses/:id | — | 204; xóa địa chỉ mặc định thì địa chỉ mới nhất còn lại thành mặc định |

## Danh mục / sản phẩm / dịch vụ (public)
- GET /categories → CategoryDto[]
- GET /products?species=dog|cat&category=<slug>&type=product|service&q=<text>&sort=newest|price_asc|price_desc&page=1&pageSize=12 → Paginated<ProductDto>
- GET /products/:slug → ProductDto (404 `PRODUCT_NOT_FOUND`)
- GET /products/:slug/related → ProductDto[] (tối đa 8)

## Đơn hàng (khách, cần đăng nhập; chỉ thấy đơn của mình)
- POST /orders (CreateOrderInput) → 201 OrderDto. Server tự lấy giá từ DB, tính tổng bằng `calcOrderTotals`, kiểm tra + trừ tồn kho trong 1 transaction (thiếu hàng → 409 `OUT_OF_STOCK`), tạo sự kiện đầu tiên "Đặt hàng thành công", tạo thông báo.
- GET /orders?status=&page=&pageSize= → Paginated<OrderSummaryDto>, mới nhất trước
- GET /orders/:id → OrderDto (đơn của người khác → 404)
- POST /orders/:id/cancel → OrderDto (chỉ khi `customerCanCancel`; hoàn lại tồn kho)

## Thông báo (khách + admin, của chính mình)
- GET /notifications?page=&pageSize= → Paginated<NotificationDto>
- GET /notifications/unread-count → {count:number}
- POST /notifications/:id/read → 204
- POST /notifications/read-all → 204
Khi trạng thái đơn đổi (admin cập nhật hoặc khách hủy), tạo thông báo cho khách + gửi email tóm tắt (best-effort). Frontend poll unread-count ~15s.

## Admin (role=admin, 403 nếu không)
- GET /admin/customers?q=&page=&pageSize= → Paginated<CustomerDto> (tìm theo tên/email/sđt)
- GET /admin/customers/:id → CustomerDto
- PATCH /admin/customers/:id/status {active:boolean} → CustomerDto (khóa → thu hồi refresh token; không được tự khóa chính mình / admin khác)
- GET /admin/customers/:id/orders?page= → Paginated<OrderSummaryDto>
- GET /admin/orders?status=&q=<mã đơn|tên|sđt>&page=&pageSize= → Paginated<OrderSummaryDto> (có `customer`)
- GET /admin/orders/:id → OrderDto (có `customer`)
- PATCH /admin/orders/:id/status (UpdateOrderStatusInput) → OrderDto. Kiểm tra `canTransition` (sai → 409 `INVALID_TRANSITION`); `location` bắt buộc khi chuyển sang shipping; hủy đơn hoàn tồn kho.
- POST /admin/orders/:id/location (UpdateOrderLocationInput) → OrderDto: cập nhật vị trí khi đang giao (thêm sự kiện shipping có location, cập nhật courier).
- GET /admin/stats → {customers:number, orders:number, revenue:number, byStatus: Record<OrderStatus, number>}

### Quản lý sản phẩm (admin)
| Method | Path | Body / Query | Trả về |
|---|---|---|---|
| GET | /admin/products | q, species, type, category, status=active\|inactive, page, pageSize | Paginated<AdminProductDto> (gồm sản phẩm đang ẩn) |
| GET | /admin/products/:id | — | AdminProductDto |
| POST | /admin/products | CreateProductInput (name, brand, type, species, categoryId, emoji?, images?, sections?, active?, variants[1..20]) | 201 AdminProductDto; slug tự sinh từ tên |
| PATCH | /admin/products/:id | UpdateProductInput (mọi trường tùy chọn; `variants` đồng bộ theo `id`: thiếu id = thêm, vắng mặt = xóa) | AdminProductDto |
| DELETE | /admin/products/:id | — | 204; đã có trong đơn hàng → 409 `PRODUCT_HAS_ORDERS` (hãy đặt `active=false`) |

## Dữ liệu seed (dev)
- Admin: admin@pawjoy.vn / Admin@12345 (đã xác thực). Khách: khach@pawjoy.vn / Khach@12345 + vài đơn mẫu đủ các trạng thái (có đơn đang giao kèm vị trí).
- Danh mục: thuc-an, do-choi, nha-chuong, ve-sinh, phu-kien, dich-vu(Spa/tiêm phòng...) × chó/mèo; ~30 sản phẩm/dịch vụ kèm biến thể.

## Biến môi trường (apps/api/.env.example)
PORT=3001, DATABASE_URL=postgres://petshop:petshop@localhost:5432/petshop, JWT_SECRET, OTP_SECRET (≥32 ký tự, bắt buộc ở production), WEB_ORIGIN=http://localhost:3000, SMTP_HOST=localhost, SMTP_PORT=1025, MAIL_FROM="PawJoy <no-reply@pawjoy.vn>", NODE_ENV, SEED_ADMIN_PASSWORD.
Frontend: NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1.

## Ghi chú triển khai (backend)
Không đổi hợp đồng ở trên; chỉ làm rõ các điểm sau:
- `OrderSummaryDto.itemCount` = số **dòng** sản phẩm trong đơn (không phải tổng số lượng); `firstItem` là dòng đầu tiên.
- `/admin/stats.revenue` = tổng `total` của các đơn **đã giao** (`delivered`).
- `POST /orders/:id/cancel` và `POST /admin/orders/:id/location` trả 200 (không phải 201). `POST /auth/verify-otp`, `/auth/login`, `/auth/refresh`, `/auth/resend-otp` trả 200.
- `resend-otp` luôn 200: khi chưa đủ 60s hoặc quá 5 lần/giờ, `resendAfter` là số giây còn phải chờ (không gửi mail mới). `register` với email đã xác thực → 409 `EMAIL_TAKEN`; email chưa xác thực → ghi đè thông tin, gửi OTP mới (429 `OTP_RESEND_TOO_SOON` nếu quá sớm).
- Mã lỗi bổ sung: `UNAUTHORIZED` 401, `FORBIDDEN` 403, `NOT_FOUND` 404, `INVALID_REFRESH_TOKEN`/`REFRESH_TOKEN_REUSED` 401, `TOO_MANY_REQUESTS` 429 (throttler), `PAYLOAD_TOO_LARGE` 413, `VARIANT_NOT_FOUND` 400 (details.variantIds), `OUT_OF_STOCK` 409 (details.items[{variantId, productName, variantLabel, available}]), `CANNOT_CANCEL` 409, `ORDER_NOT_SHIPPING` 409, `ORDER_NOT_FOUND`/`CUSTOMER_NOT_FOUND`/`NOTIFICATION_NOT_FOUND` 404, `CANNOT_MODIFY_ADMIN` 403, `PASSWORD_UNCHANGED` 400. Sai mật khẩu hiện tại khi đổi mật khẩu → 401 `INVALID_CREDENTIALS`. `ACCOUNT_LOCKED` có `details.retryAfter` (giây).
- Refresh: token vừa xoay vòng được chấp nhận lại trong 10 giây (hai request song song, vd React StrictMode); sau đó dùng lại token cũ = thu hồi cả chuỗi.
- Admin cũng nhận thông báo (đơn mới, khách hủy đơn). `POST /admin/orders/:id/location` không tạo thông báo/email cho khách; chỉ đổi trạng thái mới có.
- Mã đơn tính theo ngày giờ Việt Nam. Chi tiết đơn `destination` chỉ có khi khách gửi `recipient.lat/lng`.
- Giới hạn body JSON 32 KB; `/auth/*` mặc định 20 request/phút/IP, các route khác 120/phút/IP.

## Chức năng gộp từ nhánh của nhóm

| Method | Đường dẫn | Quyền |
|---|---|---|
| POST | `/auth/google` | công khai |
| GET, POST, PATCH, DELETE | `/admin/categories`, `.../:id` | admin (danh mục cha, ẩn/hiện) |
| GET | `/search/suggest?q=` | công khai |
| GET | `/products?brand=&ageStage=&usageNeed=&minPrice=&maxPrice=&inStock=true&sort=popular` | công khai (chịu gõ sai, có từ đồng nghĩa) |
| GET | `/catalog/facets` | công khai |
| GET, PUT | `/cart` | đăng nhập |
| GET | `/recommendations`, POST `/product-views/:slug` | đăng nhập |
| GET, PATCH, POST | `/staff/orders`, `.../:id`, `.../:id/status`, `.../:id/location` | staff, admin |
| POST | `/admin/orders/:id/refunded` | admin |
| GET, POST, PATCH, DELETE | `/admin/terms`, `.../:id` | admin |
| GET | `/promotions/active` | công khai (đặt đơn gửi `voucherCode`) |
| GET | `/orders/:id/payment` | chủ đơn |
| POST | `/orders/:id/payment/zalopay`, `.../zalopay/sync` | chủ đơn |
| POST | `/payments/webhook/bank` | header `x-webhook-secret` |
| POST | `/payments/zalopay/callback` | chữ ký MAC |
| POST | `/chatbot/message` | công khai |
| GET/POST | `/support/messages`, POST `/support/read` | đăng nhập |
| GET/POST | `/support/staff/conversations`, `.../:id/messages`, `.../:id/read` | staff, admin |
