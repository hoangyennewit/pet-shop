"use client";

import type { CategoryDto } from "@pet-shop/shared";
import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/Input";
import { buildShopUrl, PRICE_RANGES, SORT_OPTIONS, SPECIES_INFO, TYPE_OPTIONS, type ShopFilters } from "../lib";

type Facets = { brands: string[]; ageStages: string[]; usageNeeds: string[] };

export function CatalogFilters({ categories, facets, current }: { categories: CategoryDto[]; facets: Facets; current: ShopFilters }) {
  const router = useRouter();
  const go = (patch: Partial<ShopFilters>) => router.push(buildShopUrl({ ...current, ...patch }));
  const chip = (active: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
      active ? "border-brand bg-brand text-white" : "border-neutral-300 text-neutral-700 hover:border-brand hover:text-brand"
    }`;

  return (
    <div className="space-y-3 rounded-2xl border border-neutral-200 bg-brand-cream/50 p-4">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Loài thú cưng">
        <button type="button" className={chip(!current.species)} aria-pressed={!current.species} onClick={() => go({ species: undefined })}>
          Tất cả
        </button>
        {Object.entries(SPECIES_INFO).map(([k, v]) => (
          <button key={k} type="button" className={chip(current.species === k)} aria-pressed={current.species === k} onClick={() => go({ species: k })}>
            {v.emoji} {v.name}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Danh mục">
        <button type="button" className={chip(!current.category)} aria-pressed={!current.category} onClick={() => go({ category: undefined })}>
          Mọi danh mục
        </button>
        {categories.map((c) => (
          <button key={c.id} type="button" className={chip(current.category === c.slug)} aria-pressed={current.category === c.slug} onClick={() => go({ category: c.slug })}>
            {c.emoji} {c.name}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Select label="Loại" value={current.type ?? ""} onChange={(e) => go({ type: e.target.value || undefined })}>
          {TYPE_OPTIONS.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </Select>
        <Select
          label="Khoảng giá"
          value={PRICE_RANGES.find((r) => r.minPrice === current.minPrice && r.maxPrice === current.maxPrice)?.value ?? ""}
          onChange={(e) => {
            const range = PRICE_RANGES.find((r) => r.value === e.target.value);
            go({ minPrice: range?.minPrice, maxPrice: range?.maxPrice });
          }}
        >
          {PRICE_RANGES.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </Select>
        {(
          [
            ["brand", "Thương hiệu", facets.brands],
            ["ageStage", "Độ tuổi", facets.ageStages],
            ["usageNeed", "Nhu cầu", facets.usageNeeds],
          ] as const
        ).map(([key, label, options]) => (
          <Select key={key} label={label} value={current[key] ?? ""} onChange={(e) => go({ [key]: e.target.value || undefined })}>
            <option value="">Tất cả</option>
            {options.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </Select>
        ))}
        <label className="flex items-center gap-2 py-2.5 text-sm">
          <input type="checkbox" className="accent-[#ff6f0a]" checked={current.inStock === "true"} onChange={(e) => go({ inStock: e.target.checked ? "true" : undefined })} />
          Còn hàng
        </label>
        <Select label="Sắp xếp" value={current.sort ?? "newest"} onChange={(e) => go({ sort: e.target.value })}>
          {SORT_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </Select>
        {current.q && (
          <button type="button" onClick={() => go({ q: undefined })} className="rounded-full bg-brand-tint px-3 py-2 text-sm font-semibold text-brand" aria-label={`Bỏ từ khóa ${current.q}`}>
            “{current.q}” ×
          </button>
        )}
      </div>
    </div>
  );
}
