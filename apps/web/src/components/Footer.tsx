import React from "react";
import Link from "next/link";
import { PawLogo } from "@/components/Icons";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-orange-100 bg-orange-50/40">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5">
            <PawLogo size={34} />
            <span className="text-lg font-extrabold text-gray-900">
              Paw<span className="text-orange-500">Joy</span>
            </span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-gray-600">
            Mọi điều tốt nhất cho Boss yêu của bạn — thức ăn, đồ chơi, vệ sinh và phụ kiện chính hãng.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold text-gray-900">Mua sắm nhanh</h3>
          <ul className="mt-3 space-y-2 text-sm text-gray-600">
            <li><Link href="/" className="hover:text-orange-600">Trang chủ</Link></li>
            <li><Link href="/#featured-products" className="hover:text-orange-600">Sản phẩm nổi bật</Link></li>
            <li><Link href="/cart" className="hover:text-orange-600">Giỏ hàng & Mã giảm giá</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-gray-900">Tài khoản</h3>
          <ul className="mt-3 space-y-2 text-sm text-gray-600">
            <li><Link href="/profile" className="hover:text-orange-600">Thông tin cá nhân</Link></li>
            <li><Link href="/admin/products" className="hover:text-orange-600">Admin: Quản lý sản phẩm</Link></li>
            <li><Link href="/admin/categories" className="hover:text-orange-600">Admin: Quản lý danh mục</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-gray-900">Liên hệ</h3>
          <p className="mt-3 text-sm text-gray-600">Hotline: 1900 6868 (8:00 - 21:00)</p>
          <p className="mt-1 text-sm text-gray-600">Email: support@pawjoy.vn</p>
        </div>
      </div>
      <div className="border-t border-orange-100 py-4 text-center text-xs text-gray-500">
        © 2026 PawJoy Petshop. Đồ án TMDT nhóm.
      </div>
    </footer>
  );
}
