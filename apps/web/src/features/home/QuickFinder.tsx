"use client";

import type { CategoryDto } from "@pet-shop/shared";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { buildShopUrl, SPECIES_INFO } from "@/features/catalog/lib";

export function QuickFinder({ categories, ageStages, usageNeeds }: { categories: CategoryDto[]; ageStages: string[]; usageNeeds: string[] }) {
  const [ageStage, setAgeStage] = useState("");
  const [usageNeed, setUsageNeed] = useState("");
  const router = useRouter();
  const [species, setSpecies] = useState("");
  const [category, setCategory] = useState("");
  const [q, setQ] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    router.push(buildShopUrl({ species, category, ageStage, usageNeed, q: q.trim() }));
  }

  return (
    <form onSubmit={submit} className="relative z-10 mx-auto -mt-10 grid max-w-4xl gap-3 rounded-2xl border border-neutral-100 bg-white p-5 shadow-xl sm:grid-cols-3 sm:items-end">
      <Select label="Loại thú cưng" value={species} onChange={(e) => setSpecies(e.target.value)}>
        <option value="">Tất cả thú cưng</option>
        {Object.entries(SPECIES_INFO).map(([value, s]) => (
          <option key={value} value={value}>{s.name}</option>
        ))}
      </Select>
      <Select label="Độ tuổi" value={ageStage} onChange={(e) => setAgeStage(e.target.value)}>
        <option value="">Mọi độ tuổi</option>
        {ageStages.map((a) => (
          <option key={a} value={a}>{a}</option>
        ))}
      </Select>
      <Select label="Nhu cầu" value={usageNeed} onChange={(e) => setUsageNeed(e.target.value)}>
        <option value="">Tất cả nhu cầu</option>
        {usageNeeds.map((n) => (
          <option key={n} value={n}>{n}</option>
        ))}
      </Select>
      <Select label="Danh mục" value={category} onChange={(e) => setCategory(e.target.value)}>
        <option value="">Tất cả danh mục</option>
        {categories.map((c) => (
          <option key={c.id} value={c.slug}>{c.name}</option>
        ))}
      </Select>
      <Input label="Từ khóa" value={q} maxLength={100} placeholder="hạt, pate, cát vệ sinh..." onChange={(e) => setQ(e.target.value)} />
      <Button type="submit">Tìm sản phẩm</Button>
    </form>
  );
}
