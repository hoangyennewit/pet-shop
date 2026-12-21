"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { Footer } from "@/components/Footer";
import { PromoBannerCarousel } from "@/components/PromoBannerCarousel";
import { HeroFinder, type FinderFilters } from "@/components/HeroFinder";
import { ProductCard } from "@/components/ProductCard";
import { CategoryIconSvg } from "@/components/Icons";
import type { Product } from "@/features/products/types";
import { getProducts } from "@/features/products/api";
import PawJoyChatbot from '@/components/PawJoyChatbot';
import SupportChatWidget from '@/components/SupportChatWidget';
import { SHIPPING_CARRIERS, SHIPPING_ZONES, ShippingCarrierId } from "@/lib/pricing";

export default function HomePage() {
  const router = useRouter();
  const { user, hydrated } = useAuth();
  const {
    shippingZoneId,
    carrier,
    appliedCoupon,
    availableCoupons,
    availableCouponsError,
    setShippingZoneId,
    setCarrier,
    applyCoupon,
  } = useCart();
  const [petTab, setPetTab] = useState<"dog" | "cat">("dog");
  const [filters, setFilters] = useState<FinderFilters>({
    petType: "ALL",
    ageStage: "ALL",
    usageNeed: "ALL",
  });
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    void getProducts(controller.signal)
      .then((loadedProducts) => {
        if (!controller.signal.aborted) {
          setProducts(loadedProducts);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setProductsError(
            error instanceof Error
              ? error.message
              : "Không thể tải danh sách sản phẩm.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setProductsLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (hydrated && user?.role === "ADMIN") {
      router.replace("/admin/products");
    }
  }, [hydrated, user, router]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (p.status !== "ACTIVE") return false;
      if (
        filters.petType !== "ALL" &&
        p.petType !== filters.petType &&
        p.petType !== "Chó & Mèo"
      ) {
        return false;
      }
      if (
        filters.ageStage !== "ALL" &&
        p.ageStage !== filters.ageStage &&
        p.ageStage !== "Mọi độ tuổi"
      ) {
        return false;
      }
      if (filters.usageNeed !== "ALL" && p.usageNeed !== filters.usageNeed) {
        return false;
      }
      return true;
    });
  }, [products, filters]);

  const activeCategories = useMemo(() => {
    const petType = petTab === "dog" ? "Chó" : "Mèo";
    const categoryNames = new Set(
      products
        .filter((product) => product.petType === petType || product.petType === "Chó & Mèo")
        .map((product) => product.category),
    );

    return Array.from(categoryNames, (label) => ({
      id: `${petTab}-${label}`,
      label,
    }));
  }, [petTab, products]);

  const hasActiveFilters =
    filters.petType !== "ALL" ||
    filters.ageStage !== "ALL" ||
    filters.usageNeed !== "ALL";

  if (hydrated && user?.role === "ADMIN") {
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 pt-6 sm:px-6">
        {/* 1. Banner khuyến mãi chạy qua chạy lại */}
        <PromoBannerCarousel />

        {/* 2. Hero + Tìm nhanh đồ dùng cho Boss */}
        <HeroFinder onApplyFilters={setFilters} />

        {/* 3. Mua đồ chó mèo theo giống */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-orange-500">
                Mua đồ chó mèo theo giống
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                Chọn danh mục{" "}
                <strong className="font-semibold text-gray-800">
                  thức ăn, phụ kiện và đồ dùng cho chó mèo
                </strong>{" "}
                theo từng giống để tìm nhanh sản phẩm phù hợp với thú cưng của
                bạn.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setFilters({ petType: "ALL", ageStage: "ALL", usageNeed: "ALL" })
              }
              className="rounded-xl border border-orange-300 px-4 py-2 text-sm font-semibold text-orange-500 transition hover:bg-orange-50"
            >
              Xem tất cả danh mục
            </button>
          </div>

          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            {activeCategories.map((cat, idx) => {
              const iconTypes = ["food", "pate", "treats", "toys"] as const;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    setFilters({
                      petType: petTab === "dog" ? "Chó" : "Mèo",
                      ageStage: "ALL",
                      usageNeed: "ALL",
                    })
                  }
                  className="group flex flex-col items-center gap-3 text-center"
                >
                  <div className="flex h-32 w-32 items-center justify-center rounded-full bg-[#FFEAE0] transition group-hover:scale-105 group-hover:bg-[#FFDFD0] sm:h-36 sm:w-36">
                    <CategoryIconSvg
                      type={iconTypes[idx % iconTypes.length]}
                      className="h-16 w-16 sm:h-20 sm:w-20"
                    />
                  </div>
                  <span className="w-full max-w-[180px] rounded-full bg-orange-500 px-4 py-1.5 text-xs font-bold text-white shadow-xs transition group-hover:bg-orange-600 sm:text-sm">
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => setPetTab("dog")}
              className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                petTab === "dog"
                  ? "border-orange-400 bg-orange-50 text-orange-600"
                  : "border-orange-200 text-orange-500 hover:bg-orange-50"
              }`}
            >
              Xem tất cả cho chó
            </button>
            <button
              type="button"
              onClick={() => setPetTab("cat")}
              className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                petTab === "cat"
                  ? "border-orange-400 bg-orange-50 text-orange-600"
                  : "border-orange-200 text-orange-500 hover:bg-orange-50"
              }`}
            >
              Xem tất cả cho mèo
            </button>
          </div>
        </section>

        {/* 4. Các sản phẩm nổi bật */}
        <section id="featured-products" className="space-y-6 pt-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-orange-500">
                Các sản phẩm nổi bật
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                Những sản phẩm bán chạy và được đánh giá cao từ các{" "}
                <strong className="font-semibold text-gray-800">
                  thương hiệu uy tín
                </strong>{" "}
                được chọn lọc để bạn yên tâm mua sắm.
              </p>
            </div>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setFilters({
                    petType: "ALL",
                    ageStage: "ALL",
                    usageNeed: "ALL",
                  });
                }}
                className="rounded-xl border border-orange-300 bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-600 transition hover:bg-orange-100"
              >
                Xóa bộ lọc ({filteredProducts.length} kết quả)
              </button>
            ) : (
              <button
                type="button"
                className="rounded-xl border border-orange-300 px-4 py-2 text-sm font-semibold text-orange-500 transition hover:bg-orange-50"
              >
                Xem tất cả sản phẩm
              </button>
            )}
          </div>

          {/* Thanh chọn địa chỉ nhận hàng, vận chuyển & voucher đồng bộ toàn trang */}
          <div className="rounded-2xl border border-orange-100 bg-orange-50/60 p-4">
            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-gray-700">
                  📍 Địa chỉ nhận hàng (tính phí vận chuyển)
                </label>
                <select
                  value={shippingZoneId ?? ""}
                  onChange={(e) => setShippingZoneId(e.target.value || null)}
                  className="w-full rounded-xl border border-orange-200 bg-white px-3 py-2 text-xs font-medium text-gray-800 outline-none focus:border-orange-500"
                >
                  <option value="">
                    Chưa chọn địa chỉ (phí ship tạm tính 30.000đ)
                  </option>
                  {SHIPPING_ZONES.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.label} — Tiêu chuẩn {z.standardFee.toLocaleString("vi-VN")}đ
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-gray-700">
                  🚚 Đơn vị vận chuyển
                </label>
                <select
                  value={carrier}
                  onChange={(e) =>
                    setCarrier(e.target.value as ShippingCarrierId)
                  }
                  className="w-full rounded-xl border border-orange-200 bg-white px-3 py-2 text-xs font-medium text-gray-800 outline-none focus:border-orange-500"
                >
                  {SHIPPING_CARRIERS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-gray-700">
                  🎟️ Voucher áp dụng (chỉ trừ khi đủ điều kiện)
                </label>
                <select
                  value={appliedCoupon?.code ?? ""}
                  onChange={(e) => {
                    const code = e.target.value;
                    const found =
                      availableCoupons.find((c) => c.code === code) ?? null;
                    applyCoupon(found);
                  }}
                  className="w-full rounded-xl border border-orange-200 bg-white px-3 py-2 text-xs font-medium text-gray-800 outline-none focus:border-orange-500"
                >
                  <option value="">Không áp dụng voucher</option>
                  {availableCoupons.map((c) => (
                    <option key={c.id} value={c.code}>
                      {c.code} — {c.title}
                    </option>
                  ))}
                </select>
                {availableCouponsError && (
                  <p role="alert" className="mt-1 text-xs text-red-600">
                    {availableCouponsError}
                  </p>
                )}
              </div>
            </div>

            {!shippingZoneId && (
              <p className="mt-2 text-xs font-medium text-amber-800">
                * Bạn chưa chọn địa chỉ nhận hàng: giá trên thẻ đang bao gồm{" "}
                <strong>phí vận chuyển tạm tính</strong>. Nhấn vào giá hoặc biểu
                tượng <strong>ⓘ</strong> trên từng sản phẩm để xem chi tiết cấu
                thành giá.
              </p>
            )}
          </div>

          {productsLoading ? (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 py-14 text-center">
              <p className="text-sm font-medium text-gray-600">
                Đang tải sản phẩm...
              </p>
            </div>
          ) : productsError ? (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 py-14 text-center"
            >
              <p className="text-sm font-medium text-red-700">
                Không thể tải sản phẩm: {productsError}
              </p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 py-14 text-center">
              <p className="text-sm font-medium text-gray-600">
                Không tìm thấy sản phẩm phù hợp với bộ lọc hiện tại.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer />
      return (
  <main>
    {/* Nội dung trang chủ giữ nguyên */}
    <SupportChatWidget />
    <PawJoyChatbot />
  </main>
);
    </div>
  );
}
