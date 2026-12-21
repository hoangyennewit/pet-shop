"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import type { Product } from "@/features/products/types";
import { getProducts } from "@/features/products/api";
import { formatVnd } from "@/lib/format-price";
import { EditIcon, SearchIcon, TrashIcon } from "@/components/Icons";

const CATEGORY_BADGE_STYLE: Record<Product["categoryColor"], string> = {
  orange: "bg-orange-50 text-orange-600",
  purple: "bg-purple-50 text-purple-600",
  blue: "bg-blue-50 text-blue-600",
  teal: "bg-teal-50 text-teal-600",
  amber: "bg-amber-50 text-amber-700",
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [brandFilter, setBrandFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);

  // Modal state for Add / Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    category: "",
    brand: "",
    price: "",
    stock: "",
    status: "ACTIVE" as Product["status"],
  });

  useEffect(() => {
    const controller = new AbortController();
    void getProducts(controller.signal, true)
      .then((items) => {
        if (!controller.signal.aborted) setProducts(items);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(
            error instanceof Error ? error.message : "Không thể tải sản phẩm.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category))),
    [products],
  );
  const brands = useMemo(
    () => Array.from(new Set(products.map((p) => p.brand))),
    [products],
  );

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (
        search.trim() &&
        !p.name.toLowerCase().includes(search.toLowerCase()) &&
        !p.brand.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      if (categoryFilter !== "ALL" && p.category !== categoryFilter) {
        return false;
      }
      if (brandFilter !== "ALL" && p.brand !== brandFilter) return false;
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      return true;
    });
  }, [products, search, categoryFilter, brandFilter, statusFilter]);

  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const activeCount = products.filter((p) => p.status === "ACTIVE").length;
  const hiddenCount = products.filter((p) => p.status !== "ACTIVE").length;
  const newCount = products.filter((p) => p.isNew).length;

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      name: "",
      category: categories[0] ?? "",
      brand: brands[0] ?? "",
      price: "",
      stock: "",
      status: "ACTIVE",
    });
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      category: product.category,
      brand: product.brand,
      price: String(product.price),
      stock: String(product.stock),
      status: product.status,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    if (editingId) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === editingId
            ? {
                ...p,
                name: form.name.trim(),
                category: form.category,
                brand: form.brand,
                price: Number(form.price) || 0,
                stock: Number(form.stock) || 0,
                status: form.status,
              }
            : p,
        ),
      );
    } else {
      const created: Product = {
        id: `prod-${Date.now()}`,
        sku: `PJ-${Date.now().toString().slice(-4)}`,
        name: form.name.trim(),
        category: form.category,
        categoryColor: "orange",
        brand: form.brand,
        petType: "Chó & Mèo",
        ageStage: "Mọi độ tuổi",
        usageNeed: "Dinh dưỡng",
        price: Number(form.price) || 0,
        stock: Number(form.stock) || 0,
        status: form.status,
        image: "/products/hat-kho-royal-canin-2kg.png",
        isNew: true,
      };
      setProducts((prev) => [created, ...prev]);
    }
    setModalOpen(false);
  };

  const handleDelete = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setSelectedIds((prev) => prev.filter((item) => item !== id));
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">
          Quản lý sản phẩm
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Quản lý danh sách sản phẩm trong cửa hàng
        </p>
      </div>
      {loadError && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}
        </p>
      )}

      {/* Filter Toolbar + Add Button */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-[220px] flex-1 items-center rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 shadow-2xs focus-within:border-orange-400">
          <SearchIcon className="mr-2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm kiếm sản phẩm..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-700 outline-none focus:border-orange-400"
        >
          <option value="ALL">Tất cả danh mục</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={brandFilter}
          onChange={(e) => {
            setBrandFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-700 outline-none focus:border-orange-400"
        >
          <option value="ALL">Tất cả thương hiệu</option>
          {brands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-700 outline-none focus:border-orange-400"
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang bán</option>
          <option value="HIDDEN">Đang ẩn</option>
        </select>

        <button
          type="button"
          onClick={openAddModal}
          className="ml-auto rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600"
        >
          + Thêm sản phẩm
        </button>
      </div>

      {/* 4 KPI Cards (khớp ảnh Figma Admin) */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Tổng sản phẩm",
            value: products.length,
            growth: "+12%",
            icon: "📦",
          },
          {
            label: "Sản phẩm đang bán",
            value: activeCount,
            growth: "+8%",
            icon: "🛒",
          },
          {
            label: "Sản phẩm ẩn",
            value: hiddenCount,
            growth: "+2%",
            icon: "🙈",
          },
          {
            label: "Sản phẩm mới",
            value: newCount,
            growth: "+140%",
            icon: "✨",
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="flex items-center justify-between rounded-2xl border border-gray-100 bg-white p-5 shadow-2xs"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-orange-50 text-lg">
                {kpi.icon}
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500">{kpi.label}</p>
                <p className="mt-0.5 text-2xl font-extrabold text-gray-900">
                  {kpi.value}
                </p>
                <p className="mt-0.5 text-xs font-bold text-emerald-600">
                  ↑ {kpi.growth}
                </p>
              </div>
            </div>

            <svg
              viewBox="0 0 64 28"
              className="h-8 w-16 text-orange-400"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 24 L16 18 L28 21 L42 10 L52 13 L62 4"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        ))}
      </div>

      {/* Product Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-gray-100 bg-gray-50/70 text-xs font-bold text-gray-500">
              <tr>
                <th className="w-10 px-4 py-3.5">
                  <input
                    type="checkbox"
                    checked={
                      paginated.length > 0 &&
                      paginated.every((p) => selectedIds.includes(p.id))
                    }
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedIds(paginated.map((p) => p.id));
                      } else {
                        setSelectedIds([]);
                      }
                    }}
                    className="h-4 w-4 rounded accent-orange-500"
                  />
                </th>
                <th className="px-4 py-3.5">Sản phẩm</th>
                <th className="px-4 py-3.5">Danh mục</th>
                <th className="px-4 py-3.5">Thương hiệu</th>
                <th className="px-4 py-3.5">Giá bán</th>
                <th className="px-4 py-3.5">Tồn kho</th>
                <th className="px-4 py-3.5">Trạng thái</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-gray-500">
                    Đang tải sản phẩm...
                  </td>
                </tr>
              ) : (
                paginated.map((product) => (
                <tr
                  key={product.id}
                  className="transition hover:bg-orange-50/30"
                >
                  <td className="px-4 py-3.5">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(product.id)}
                      onChange={() => toggleSelect(product.id)}
                      className="h-4 w-4 rounded accent-orange-500"
                    />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-gray-100 bg-gray-50">
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          unoptimized
                          sizes="44px"
                          className="object-contain p-1"
                        />
                      </div>
                      <span className="max-w-[230px] font-semibold text-gray-900">
                        {product.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                        CATEGORY_BADGE_STYLE[product.categoryColor]
                      }`}
                    >
                      {product.category}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-medium text-gray-700">
                    {product.brand}
                  </td>
                  <td className="px-4 py-3.5 font-extrabold text-[#F95700]">
                    {formatVnd(product.price)}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-gray-700">
                    {product.stock}
                  </td>
                  <td className="px-4 py-3.5">
                    {product.status === "ACTIVE" ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Đang bán
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
                        <span className="h-1.5 w-1.5 rounded-full bg-gray-400" />
                        Đang ẩn
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(product)}
                        title="Chỉnh sửa"
                        className="rounded-lg border border-gray-200 p-1.5 text-gray-600 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600"
                      >
                        <EditIcon className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(product.id)}
                        title="Xóa"
                        className="rounded-lg border border-gray-200 p-1.5 text-red-500 transition hover:border-red-200 hover:bg-red-50"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-5 py-3.5 text-xs text-gray-500">
          <span>
            Hiển thị{" "}
            {filtered.length === 0 ? 0 : (page - 1) * pageSize + 1} –{" "}
            {Math.min(page * pageSize, filtered.length)} trong tổng số{" "}
            {filtered.length} sản phẩm
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40"
            >
              ‹
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold ${
                  num === page
                    ? "bg-orange-500 text-white"
                    : "border border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40"
            >
              ›
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-gray-900">
                {editingId ? "Chỉnh sửa sản phẩm" : "Thêm sản phẩm mới"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-gray-600">
                Tên sản phẩm *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="VD: Thức ăn hạt Royal Canin..."
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-orange-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-gray-600">
                  Danh mục
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-400"
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-gray-600">
                  Thương hiệu
                </label>
                <select
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-400"
                >
                  {brands.map((brand) => (
                    <option key={brand} value={brand}>
                      {brand}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-gray-600">
                  Giá bán (VNĐ)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-gray-600">
                  Tồn kho
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-400"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-gray-600">
                Trạng thái
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    status: e.target.value as Product["status"],
                  })
                }
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-400"
              >
                <option value="ACTIVE">Đang bán</option>
                <option value="HIDDEN">Đang ẩn</option>
                <option value="DRAFT">Bản nháp</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-xl bg-orange-500 px-5 py-2 text-sm font-bold text-white hover:bg-orange-600"
              >
                Lưu sản phẩm
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
