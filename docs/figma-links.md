# PawJoy — Figma Links & Luồng Người Dùng

- **Figma chính**: [PawJoy TMDT Design](https://www.figma.com/design/zaSIZHWi8GVDcaIIYFmuMA/TMDT?node-id=0-1&p=f&t=5Ix3X5YudE9NZ55R-0)

## Bảng ánh xạ Màn hình ↔ Route (`apps/web`)

| Màn hình | Route Next.js | Ảnh tham chiếu trong `assets/` | Task nhóm |
| :--- | :--- | :--- | :--- |
| Trang chủ (Banner carousel, Hero tìm nhanh, Danh mục theo giống, SP nổi bật) | `/` | `assets/*_f7915f...jpg`, `assets/*_bca520...jpg` | Chung / Homepage |
| Thông tin cá nhân (Xem / Chỉnh sửa / Đổi mật khẩu) | `/profile` | `assets/*_9b99e0...jpg`, `assets/*_c5875e...jpg`, `assets/*_2a114e...jpg` | Profile |
| Giỏ hàng & chọn mã giảm giá | `/cart` | *(Theo Figma)* | **Task 4** |
| Thanh toán (COD, QR, ví điện tử) | `/checkout` *(chờ thành viên phụ trách)* | *(Theo Figma)* | Task 5 |
| Quản lý đơn hàng của tôi | `/profile` (tab Đơn hàng) / `/orders` | *(Theo Figma)* | Task 6 |
| Admin — Quản lý sản phẩm | `/admin/products` | `assets/*_2229ec...jpg` | **Task 7.1** |
| Admin — Quản lý danh mục & tiêu chí | `/admin/categories` | `assets/*_a970d7...jpg` | **Task 7.1** |

## Design Tokens (trích từ Figma PawJoy)

- **Màu chủ đạo (Primary Orange)**: `#F97316` / `#FF7A1A` (hover `#EA580C`)
- **Màu cam nhạt (Soft Orange / Pill)**: `#FFF3E8` / `#FFEDD5`
- **Màu giá bán (Price Red-Orange)**: `#E53935` / `#F95700`
- **Màu trạng thái Active**: nền `#DCFCE7`, chữ `#15803D`
- **Nền trang**: `#FFFFFF` (Client), `#F8FAFC` (Admin)
- **Bo góc**: Card `16px`, Button pill `9999px` / `12px`, Input `10px`
