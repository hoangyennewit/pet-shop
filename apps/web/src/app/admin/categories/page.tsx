"use client";

import React, { useEffect, useMemo, useState } from "react";
import { getCatalogMetadata } from "@/features/catalog/api";
import type {
  AttributeItem,
  CategoryItem,
} from "@/features/catalog/types";
import { EditIcon, SearchIcon, TrashIcon } from "@/components/Icons";

type CategoryTab = "categories" | "brands" | "petTypes" | "ageStages" | "usageNeeds";

const TABS: { id: CategoryTab; label: string; icon: string }[] = [
  { id: "categories", label: "Danh mục sản phẩm", icon: "⊞" },
  { id: "brands", label: "Thương hiệu", icon: "☆" },
  { id: "petTypes", label: "Loại thú cưng", icon: "🐾" },
  { id: "ageStages", label: "Độ tuổi", icon: "📅" },
  { id: "usageNeeds", label: "Nhu cầu sử dụng", icon: "♡" },
];

export default function AdminCategoriesPage() {
  const [activeTab, setActiveTab] = useState<CategoryTab>("categories");
  const [search, setSearch] = useState("");
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [expandedParents, setExpandedParents] = useState<Record<string, boolean>>({});

  // Secondary tabs state
  const [brands, setBrands] = useState<AttributeItem[]>([]);
  const [petTypes, setPetTypes] = useState<AttributeItem[]>([]);
  const [ageStages, setAgeStages] = useState<AttributeItem[]>([]);
  const [usageNeeds, setUsageNeeds] = useState<AttributeItem[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void getCatalogMetadata(controller.signal)
      .then((metadata) => {
        if (controller.signal.aborted) return;
        setCategories(metadata.categories);
        setBrands(metadata.brands);
        setPetTypes(metadata.petTypes);
        setAgeStages(metadata.ageStages);
        setUsageNeeds(metadata.usageNeeds);
        setExpandedParents(
          Object.fromEntries(
            metadata.categories
              .filter((category) => category.parentId === null)
              .map((category) => [category.id, true]),
          ),
        );
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Không thể tải dữ liệu danh mục.",
          );
        }
      });
    return () => controller.abort();
  }, []);

  // Right form panel state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState<string>("");
  const [displayOrder, setDisplayOrder] = useState<number>(1);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [iconPreviewName, setIconPreviewName] = useState<string>("");

  const rootCategories = useMemo(
    () =>
      categories
        .filter((c) => c.parentId === null)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [categories],
  );

  const filteredRoots = useMemo(() => {
    if (!search.trim()) return rootCategories;
    const q = search.toLowerCase();
    return rootCategories.filter((root) => {
      const children = categories.filter((c) => c.parentId === root.id);
      return (
        root.name.toLowerCase().includes(q) ||
        children.some((ch) => ch.name.toLowerCase().includes(q))
      );
    });
  }, [rootCategories, categories, search]);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setParentId("");
    setDisplayOrder(1);
    setIsActive(true);
    setIconPreviewName("");
  };

  const handleEditCategory = (item: CategoryItem) => {
    setEditingId(item.id);
    setName(item.name);
    setParentId(item.parentId ?? "");
    setDisplayOrder(item.displayOrder);
    setIsActive(item.status === "ACTIVE");
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (activeTab === "categories") {
      const parentObj = categories.find((c) => c.id === parentId) ?? null;
      if (editingId) {
        setCategories((prev) =>
          prev.map((c) =>
            c.id === editingId
              ? {
                  ...c,
                  name: name.trim(),
                  parentId: parentObj ? parentObj.id : null,
                  parentName: parentObj ? parentObj.name : null,
                  displayOrder,
                  status: isActive ? "ACTIVE" : "HIDDEN",
                }
              : c,
          ),
        );
      } else {
        const created: CategoryItem = {
          id: `cat-${Date.now()}`,
          name: name.trim(),
          parentId: parentObj ? parentObj.id : null,
          parentName: parentObj ? parentObj.name : null,
          icon: parentObj ? "🐾" : "📦",
          iconBg: "bg-orange-100 text-orange-600",
          status: isActive ? "ACTIVE" : "HIDDEN",
          displayOrder,
        };
        setCategories((prev) => [...prev, created]);
      }
      resetForm();
      return;
    }

    // Other attribute tabs
    const newItem: AttributeItem = {
      id: `${activeTab}-${Date.now()}`,
      name: name.trim(),
      description: "Tiêu chí phân loại PawJoy",
      status: isActive ? "ACTIVE" : "HIDDEN",
      displayOrder,
      itemCount: 0,
    };

    if (activeTab === "brands") setBrands((prev) => [...prev, newItem]);
    if (activeTab === "petTypes") setPetTypes((prev) => [...prev, newItem]);
    if (activeTab === "ageStages") setAgeStages((prev) => [...prev, newItem]);
    if (activeTab === "usageNeeds") setUsageNeeds((prev) => [...prev, newItem]);
    resetForm();
  };

  const handleDeleteCategory = (id: string) => {
    setCategories((prev) =>
      prev.filter((c) => c.id !== id && c.parentId !== id),
    );
    if (editingId === id) resetForm();
  };

  const activeAttributeList =
    activeTab === "brands"
      ? brands
      : activeTab === "petTypes"
        ? petTypes
        : activeTab === "ageStages"
          ? ageStages
          : usageNeeds;

  const handleDeleteAttribute = (id: string) => {
    if (activeTab === "brands") setBrands((prev) => prev.filter((x) => x.id !== id));
    if (activeTab === "petTypes") setPetTypes((prev) => prev.filter((x) => x.id !== id));
    if (activeTab === "ageStages") setAgeStages((prev) => prev.filter((x) => x.id !== id));
    if (activeTab === "usageNeeds") setUsageNeeds((prev) => prev.filter((x) => x.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">
          Quản lý danh mục
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Quản lý danh mục sản phẩm, thương hiệu và các tiêu chí khác
        </p>
      </div>
      {loadError && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}
        </p>
      )}

      {/* 5 Tabs (khớp ảnh Figma Admin Quản lý danh mục) */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-1">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setSearch("");
                resetForm();
              }}
              className={`flex items-center gap-2 rounded-t-xl px-4 py-2.5 text-sm font-semibold transition ${
                active
                  ? "border-b-2 border-orange-500 bg-orange-50/70 text-orange-600"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Content */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left Table Panel */}
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xs xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
            <h2 className="text-base font-extrabold text-gray-900">
              {TABS.find((t) => t.id === activeTab)?.label} (
              {activeTab === "categories"
                ? categories.length
                : activeAttributeList.length}
              )
            </h2>

            <div className="flex w-full max-w-xs items-center rounded-xl border border-gray-200 bg-gray-50/70 px-3 py-2 focus-within:border-orange-400 focus-within:bg-white">
              <SearchIcon className="mr-2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm kiếm danh mục..."
                className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
              />
            </div>
          </div>

          {activeTab === "categories" ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="border-b border-gray-100 bg-gray-50/60 text-xs font-bold text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Danh mục</th>
                    <th className="px-4 py-3">Danh mục cha</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-center">Thứ tự</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredRoots.map((root) => {
                    const children = categories
                      .filter((c) => c.parentId === root.id)
                      .sort((a, b) => a.displayOrder - b.displayOrder);
                    const isOpen = expandedParents[root.id] ?? true;

                    return (
                      <React.Fragment key={root.id}>
                        {/* Parent Row */}
                        <tr className="bg-white hover:bg-orange-50/30">
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedParents((prev) => ({
                                    ...prev,
                                    [root.id]: !isOpen,
                                  }))
                                }
                                className="flex h-5 w-5 items-center justify-center rounded text-xs text-gray-500 hover:bg-gray-100"
                              >
                                {isOpen ? "▾" : "▸"}
                              </button>
                              <span
                                className={`flex h-8 w-8 items-center justify-center rounded-lg text-base ${root.iconBg}`}
                              >
                                {root.icon}
                              </span>
                              <span className="font-bold text-gray-900">
                                {root.name}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-gray-400">-</td>
                          <td className="px-4 py-3.5">
                            <StatusPill active={root.status === "ACTIVE"} />
                          </td>
                          <td className="px-4 py-3.5 text-center font-semibold text-gray-700">
                            {root.displayOrder}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleEditCategory(root)}
                                className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600"
                              >
                                <EditIcon className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCategory(root.id)}
                                className="rounded-lg border border-gray-200 p-1.5 text-red-500 hover:border-red-200 hover:bg-red-50"
                              >
                                <TrashIcon className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Children Rows */}
                        {isOpen &&
                          children.map((child) => (
                            <tr
                              key={child.id}
                              className="bg-gray-50/30 hover:bg-orange-50/30"
                            >
                              <td className="py-3 pl-12 pr-4">
                                <div className="flex items-center gap-2.5">
                                  <span className="text-gray-300">└</span>
                                  <span
                                    className={`flex h-7 w-7 items-center justify-center rounded-lg text-sm ${child.iconBg}`}
                                  >
                                    {child.icon}
                                  </span>
                                  <span className="font-medium text-gray-800">
                                    {child.name}
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-xs text-gray-500">
                                {child.parentName}
                              </td>
                              <td className="px-4 py-3">
                                <StatusPill active={child.status === "ACTIVE"} />
                              </td>
                              <td className="px-4 py-3 text-center text-gray-700">
                                {child.displayOrder}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleEditCategory(child)}
                                    className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600"
                                  >
                                    <EditIcon className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteCategory(child.id)}
                                    className="rounded-lg border border-gray-200 p-1.5 text-red-500 hover:border-red-200 hover:bg-red-50"
                                  >
                                    <TrashIcon className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="border-b border-gray-100 bg-gray-50/60 text-xs font-bold text-gray-500">
                  <tr>
                    <th className="px-5 py-3">Tên</th>
                    <th className="px-4 py-3">Mô tả</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-center">Sản phẩm</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {activeAttributeList
                    .filter((item) =>
                      item.name.toLowerCase().includes(search.toLowerCase()),
                    )
                    .map((item) => (
                      <tr key={item.id} className="hover:bg-orange-50/30">
                        <td className="px-5 py-3.5 font-bold text-gray-900">
                          {item.name}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-gray-500">
                          {item.description}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusPill active={item.status === "ACTIVE"} />
                        </td>
                        <td className="px-4 py-3.5 text-center font-semibold text-gray-700">
                          {item.itemCount}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteAttribute(item.id)}
                            className="rounded-lg border border-gray-200 p-1.5 text-red-500 hover:border-red-200 hover:bg-red-50"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Add / Edit Form Panel (khớp ảnh Figma) */}
        <form
          onSubmit={handleSaveCategory}
          className="h-fit space-y-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-2xs xl:col-span-4"
        >
          <div className="flex items-center gap-2.5 border-b border-gray-100 pb-3.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500 text-sm font-bold text-white">
              +
            </span>
            <h2 className="text-base font-extrabold text-gray-900">
              {editingId ? "Chỉnh sửa danh mục" : "Thêm danh mục"}
            </h2>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-700">
              Tên danh mục <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nhập tên danh mục..."
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>

          {activeTab === "categories" && (
            <div>
              <label className="mb-1.5 block text-xs font-bold text-gray-700">
                Danh mục cha
              </label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-700 outline-none focus:border-orange-400"
              >
                <option value="">Không có (Danh mục gốc)</option>
                {rootCategories.map((root) => (
                  <option key={root.id} value={root.id}>
                    {root.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-700">
              Icon / Hình ảnh
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/60 px-4 py-6 text-center transition hover:border-orange-300 hover:bg-orange-50/30">
              <span className="text-2xl text-gray-400">🖼️</span>
              <span className="mt-1.5 text-xs font-semibold text-gray-600">
                {iconPreviewName || "Nhấn để tải ảnh lên"}
              </span>
              <span className="mt-0.5 text-[11px] text-gray-400">
                (PNG, JPG, tối đa 2MB)
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg"
                className="hidden"
                onChange={(e) =>
                  setIconPreviewName(e.target.files?.[0]?.name ?? "")
                }
              />
            </label>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-700">
              Thứ tự hiển thị
            </label>
            <input
              type="number"
              min={1}
              value={displayOrder}
              onChange={(e) => setDisplayOrder(Number(e.target.value) || 1)}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-700">
              Trạng thái
            </label>
            <button
              type="button"
              onClick={() => setIsActive((v) => !v)}
              className="flex items-center gap-3"
            >
              <span
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                  isActive ? "bg-orange-500" : "bg-gray-300"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                    isActive ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </span>
              <span className="text-sm font-medium text-gray-700">
                {isActive ? "Hiển thị" : "Đang ẩn"}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              ↻ Đặt lại
            </button>
            <button
              type="submit"
              className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600"
            >
              💾 Lưu danh mục
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function StatusPill({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      Đang hoạt động
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
      <span className="h-1.5 w-1.5 rounded-full bg-gray-400" />
      Đang ẩn
    </span>
  );
}
