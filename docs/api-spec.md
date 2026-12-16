# PawJoy — Đặc Tả API (API Specification)

Base URL local: `http://localhost:3000/api` (hoặc cấu hình qua `NEXT_PUBLIC_API_URL`).

## 1. Trang chủ & Danh mục công khai

| Method | Endpoint | Mô tả |
| :--- | :--- | :--- |
| `GET` | `/categories` | Lấy danh sách danh mục (hỗ trợ cây cha–con, lọc theo `petType`) |
| `GET` | `/products` | Lấy danh sách sản phẩm (hỗ trợ query: `search`, `categoryId`, `brandId`, `petTypeId`, `ageStageId`, `usageNeedId`, `featured`, `page`, `limit`) |
| `GET` | `/products/:id` | Lấy chi tiết sản phẩm & biến thể |

## 2. Thông tin cá nhân (`/profile`)

| Method | Endpoint | Mô tả |
| :--- | :--- | :--- |
| `GET` | `/users/me` | Lấy thông tin người dùng đang đăng nhập |
| `PATCH` | `/users/me` | Cập nhật `fullName`, `phone`, `email`, `gender`, `dateOfBirth`, `avatarUrl` |
| `POST` | `/auth/change-password` | Đổi mật khẩu (`currentPassword`, `newPassword`, `confirmPassword`) |

## 3. Task 4 — Giỏ hàng, Tính giá đồng bộ & Mã giảm giá (`/cart`, `/pricing`)

| Method | Endpoint | Mô tả |
| :--- | :--- | :--- |
| `GET` | `/pricing/config` | Lấy danh sách vùng vận chuyển, đơn vị vận chuyển và voucher khả dụng |
| `POST` | `/pricing/quote-products` | Tính giá hiển thị cuối cùng cho danh sách sản phẩm trang chủ (giá sau giảm − voucher hợp lệ + phí ship) |
| `POST` | `/pricing/quote-cart` | Xác thực & tính tổng tiền giỏ hàng phía Backend |
| `POST` | `/pricing/orders` | Tính toán lại toàn bộ số tiền phía server chống giả mạo và lưu snapshot giá đơn hàng |
| `GET` | `/pricing/orders` | Lấy danh sách đơn hàng kèm snapshot giá tại thời điểm đặt |
| `GET` | `/cart` | Lấy giỏ hàng hiện tại của user (kèm `items`, `subtotal`, `discount`, `total`) |
| `POST` | `/cart/items` | Thêm sản phẩm vào giỏ (`productId`, `variantId`, `quantity`) |
| `PATCH` | `/cart/items/:itemId` | Cập nhật số lượng sản phẩm trong giỏ (`quantity`) |
| `DELETE` | `/cart/items/:itemId` | Xóa sản phẩm khỏi giỏ |
| `GET` | `/promotions/available` | Lấy danh sách mã giảm giá khả dụng (`PERCENT`, `FIXED`, `FREE_SHIP`) |
| `POST` | `/cart/apply-promotion` | Áp dụng mã giảm giá (`code`, `selectedItemIds`) |

## 4. Task 7.1 — Admin: Quản lý sản phẩm & Danh mục (`/admin/*`)

### Quản lý sản phẩm
| Method | Endpoint | Mô tả |
| :--- | :--- | :--- |
| `GET` | `/admin/products` | Danh sách sản phẩm + thống kê 4 KPI (`total`, `active`, `hidden`, `newCount`) + bộ lọc & phân trang |
| `POST` | `/admin/products` | Tạo sản phẩm mới |
| `PATCH` | `/admin/products/:id` | Cập nhật thông tin / trạng thái (`ACTIVE`, `HIDDEN`, `DRAFT`) / tồn kho |
| `DELETE` | `/admin/products/:id` | Xóa sản phẩm |

### Quản lý danh mục & tiêu chí
| Method | Endpoint | Mô tả |
| :--- | :--- | :--- |
| `GET` | `/admin/categories` | Danh sách danh mục dạng cây cha–con |
| `POST` | `/admin/categories` | Thêm danh mục (`name`, `parentId`, `iconUrl`, `displayOrder`, `isActive`) |
| `PATCH` | `/admin/categories/:id` | Cập nhật danh mục |
| `DELETE` | `/admin/categories/:id` | Xóa danh mục |
| `GET / POST / PATCH / DELETE` | `/admin/brands` | CRUD Thương hiệu |
| `GET / POST / PATCH / DELETE` | `/admin/pet-types` | CRUD Loại thú cưng |
| `GET / POST / PATCH / DELETE` | `/admin/age-stages` | CRUD Độ tuổi |
| `GET / POST / PATCH / DELETE` | `/admin/usage-needs` | CRUD Nhu cầu sử dụng |
